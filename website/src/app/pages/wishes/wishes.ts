import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { failureText } from '../../api/errors';
import { Api, WishView } from '../../api/generated';
import { Auth } from '../../auth/auth';
import { DatePicker } from '../../ui/date-picker';

/** Whether KAI sells the day as weekend. A day is e.g 2027-01-14. */
export function isWeekend(day: string): boolean {
  return [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());
}

/** Where KAI sells its tickets. */
const BOOKING_URL = 'https://computicket.dk/kbhswc';

/** How often the free times are read again while the page is open. */
const REFRESH_MS = 30_000;

/** The hours a visit can be wished for: 06:00 to 22:00. */
const HOURS = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`);

/** Dine ønsker: when the user wants to go, and the wishes they have. */
@Component({
  selector: 'app-wishes',
  imports: [DatePicker, DatePipe, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './wishes.html',
  styleUrl: './wishes.scss',
})
export class Wishes {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);

  protected readonly user = this.auth.user;
  protected readonly hours = HOURS;
  protected readonly bookingUrl = BOOKING_URL;
  /** torsdag d. 14. januar 2027 */
  protected readonly dayFormat = "EEEE 'd.' d. MMMM y";
  /** Today in Copenhagen: the Swedish way to write a date is 2027-01-14. */
  protected readonly today = new Date().toLocaleDateString('sv-SE', {
    timeZone: 'Europe/Copenhagen',
  });

  protected readonly day = signal('');
  protected readonly fromTime = signal('07:00');
  protected readonly toTime = signal('22:00');
  protected readonly kind = computed(() => {
    if (!this.day()) return '';
    return isWeekend(this.day()) ? 'Weekend' : 'Hverdag';
  });

  /** undefined until they are read. */
  protected readonly wishes = signal<WishView[] | undefined>(undefined);
  protected readonly busy = signal(false);
  protected readonly failure = signal('');
  private readonly datePicker = viewChild.required(DatePicker);

  constructor() {
    void this.run(async () => undefined);
    const refreshing = setInterval(() => void this.refresh(), REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(refreshing));
  }

  protected async create(): Promise<void> {
    if (!this.day()) {
      this.failure.set('Vælg en gyldig dato');
      return;
    }
    const wish = { day: this.day(), fromTime: this.fromTime(), toTime: this.toTime() };
    const made = await this.run(async () => {
      await firstValueFrom(this.api.createWish(wish));
    });
    // Last, as an empty field shows that the next wish can be made
    if (made) this.datePicker().clear();
  }

  protected delete(wish: WishView): void {
    void this.run(() => firstValueFrom(this.api.deleteWish({ id: wish.id })));
  }

  protected signOut(): void {
    void this.run(() => this.auth.signOut(), false);
  }

  /** Reads the wishes again behind the scenes. A failure isn't told, as the next one may work. */
  private async refresh(): Promise<void> {
    if (this.busy() || document.hidden) return;
    try {
      const wishes = await firstValueFrom(this.api.getWishes());
      if (!this.busy()) this.wishes.set(wishes);
    } catch (err) {
      console.error(err);
    }
  }

  /** Does a change, one at a time, and reads the wishes again. Gives whether it was done. */
  private async run(change: () => Promise<void>, reload = true): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.failure.set('');
    try {
      await change();
      if (reload) this.wishes.set(await firstValueFrom(this.api.getWishes()));
      return true;
    } catch (err) {
      this.failure.set(failureText(err));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
