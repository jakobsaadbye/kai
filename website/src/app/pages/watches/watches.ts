import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { failureText } from '../../api/errors';
import { Api, OpenDay, OpenTime, TimesView, UsualTime, WatchView } from '../../api/generated';
import { Auth } from '../../auth/auth';
import { DatePicker } from '../../ui/date-picker';

/** Where KAI sells its tickets. */
const BOOKING_URL = 'https://computicket.dk/kbhswc/booking?organizers=103829';

/** How often the free times are read again while the page is open. */
const REFRESH_MS = 30_000;

/** A time of the day that can be watched. */
export interface Choice {
  startTime: string;
  endTime?: string;
}

/**
 * The times to choose from on a day KAI hasn't opened: the usual ones, and those that are watched already, so they can be
 * taken off again.
 */
export function choicesOf(usual: UsualTime[], watched: string[]): Choice[] {
  const others = watched.filter((w) => !usual.some((u) => u.startTime === w));
  return [...usual, ...others.map((startTime) => ({ startTime }))].sort((a, b) =>
    a.startTime.localeCompare(b.startTime),
  );
}

/** The times to watch on a day KAI hasn't opened, the watch list, and for information the days it has. */
@Component({
  selector: 'app-watches',
  imports: [DatePicker, DatePipe, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './watches.html',
  styleUrl: './watches.scss',
})
export class Watches {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly injector = inject(Injector);

  protected readonly user = this.auth.user;
  protected readonly bookingUrl = BOOKING_URL;
  /** torsdag d. 14. januar 2027 */
  protected readonly dayFormat = "EEEE 'd.' d. MMMM y";
  /** Today in Copenhagen: the Swedish way to write a date is 2027-01-14. */
  protected readonly today = new Date().toLocaleDateString('sv-SE', {
    timeZone: 'Europe/Copenhagen',
  });

  /** undefined until they are read. */
  protected readonly times = signal<TimesView | undefined>(undefined);
  protected readonly watches = signal<WatchView[] | undefined>(undefined);

  /** The day that is chosen, and the start times that are chosen on it. */
  protected readonly day = signal('');
  protected readonly chosen = signal<string[]>([]);
  protected readonly choices = computed(() =>
    choicesOf(this.times()?.usual ?? [], this.watchedOn(this.day())),
  );

  /** The open days without a free time. */
  protected readonly fullDays = computed(() =>
    (this.times()?.open ?? []).filter((o) => !this.freeTimes(o).length).map((o) => o.day),
  );

  protected readonly busy = signal(false);
  protected readonly failure = signal('');
  private readonly datePicker = viewChild.required(DatePicker);
  private readonly legend = viewChild<ElementRef<HTMLElement>>('legend');

  constructor() {
    void this.run(async () => undefined);
    const refreshing = setInterval(() => void this.refresh(), REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(refreshing));
  }

  protected chooseDay(day: string): void {
    this.failure.set('');
    this.day.set(day);
    this.chosen.set(this.watchedOn(day));
  }

  /** Chooses a day that isn't the one in the date field, or none, so the field is emptied. */
  private leaveField(day: string): void {
    this.datePicker().clear();
    this.chooseDay(day);
  }

  protected change(watch: WatchView): void {
    this.leaveField(watch.day);
    afterNextRender(() => this.legend()?.nativeElement.focus(), { injector: this.injector });
  }

  protected toggle(startTime: string): void {
    this.chosen.update((all) =>
      all.includes(startTime) ? all.filter((t) => t !== startTime) : [...all, startTime],
    );
  }

  protected chooseAll(): void {
    this.chosen.set(this.choices().map((c) => c.startTime));
  }

  protected async save(): Promise<void> {
    if (!this.day()) {
      this.failure.set('Vælg en gyldig dato');
      return;
    }
    if (this.isOpen(this.day())) return;
    if (!this.chosen().length) {
      this.failure.set('Vælg mindst én tid');
      return;
    }
    const watch = { day: this.day(), startTimes: this.chosen() };
    // Last, as the choice goes away when it is on the list
    if (await this.run(() => firstValueFrom(this.api.saveWatch(watch)))) this.leaveField('');
  }

  protected async remove(watch: WatchView): Promise<void> {
    const removed = { day: watch.day, startTimes: [] };
    const done = await this.run(() => firstValueFrom(this.api.saveWatch(removed)));
    if (done && this.day() === watch.day) this.leaveField('');
  }

  protected signOut(): void {
    void this.run(() => this.auth.signOut(), false);
  }

  protected isOpen(day: string): boolean {
    return !!this.times()?.open.some((o) => o.day === day);
  }

  protected isWatched(day: string): boolean {
    return this.watchedOn(day).length > 0;
  }

  protected freeTimes(open: OpenDay): OpenTime[] {
    return open.times.filter((t) => t.freeSpots > 0);
  }

  /** e.g 07:00, 09:30 og 16:40 */
  protected listText(times: string[]): string {
    return new Intl.ListFormat('da').format(times);
  }

  private watchedOn(day: string): string[] {
    return this.watches()?.find((w) => w.day === day)?.startTimes ?? [];
  }

  private async read(): Promise<void> {
    const [times, watches] = await Promise.all([
      firstValueFrom(this.api.getTimes()),
      firstValueFrom(this.api.getWatches()),
    ]);
    this.times.set(times);
    this.watches.set(watches);
  }

  /** Reads everything again behind the scenes. A failure isn't told, as the next one may work. */
  private async refresh(): Promise<void> {
    if (this.busy() || document.hidden) return;
    try {
      await this.read();
    } catch (err) {
      console.error(err);
    }
  }

  /** Does a change, one at a time, and reads everything again. Gives whether it was done. */
  private async run(change: () => Promise<void>, reload = true): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.failure.set('');
    try {
      await change();
      if (reload) await this.read();
      return true;
    } catch (err) {
      this.failure.set(failureText(err));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
