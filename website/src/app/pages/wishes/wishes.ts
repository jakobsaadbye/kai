import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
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
  }

  protected create(): void {
    if (!this.day()) {
      this.failure.set('Vælg en gyldig dato');
      return;
    }
    const wish = { day: this.day(), fromTime: this.fromTime(), toTime: this.toTime() };
    void this.run(async () => {
      await firstValueFrom(this.api.createWish(wish));
      this.datePicker().clear();
    });
  }

  protected delete(wish: WishView): void {
    void this.run(() => firstValueFrom(this.api.deleteWish({ id: wish.id })));
  }

  protected signOut(): void {
    void this.run(() => this.auth.signOut(), false);
  }

  /** Does a change, one at a time, and reads the wishes again. */
  private async run(change: () => Promise<void>, reload = true): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set('');
    try {
      await change();
      if (reload) this.wishes.set(await firstValueFrom(this.api.getWishes()));
    } catch (err) {
      this.failure.set(failureText(err));
    } finally {
      this.busy.set(false);
    }
  }
}
