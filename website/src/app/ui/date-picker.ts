import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { datePicker } from 'dkfds';

/**
 * The date picker of Det Fælles Designsystem: a field to type 14/01/2027 in, and a calendar.
 *
 *     <app-date-picker inputId="day" [min]="today" [taken]="fullDays()" (picked)="day.set($event)" />
 *
 * picked gives 2027-01-14, or an empty text while the field has no whole date.
 */
@Component({
  selector: 'app-date-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="date-picker" [attr.data-min-date]="min()">
      <input
        type="text"
        class="form-input"
        [id]="inputId()"
        [attr.aria-describedby]="describedBy()"
      />
    </div>
  `,
})
export class DatePicker {
  readonly inputId = input.required<string>();
  readonly describedBy = input<string>();
  /** The first day that can be picked, e.g 2027-01-14. */
  readonly min = input.required<string>();
  /** The days that are crossed out in the calendar as optaget, and can't be picked there. */
  readonly taken = input<string[]>([]);
  readonly picked = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const host = this.host;
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      datePicker.on(host);
      // The design system draws the calendar anew for each month, and can't leave single days out itself. The days are not
      // disabled, as the arrow keys move from day to day
      const drawn = new MutationObserver(() => this.crossOut());
      drawn.observe(host, { childList: true, subtree: true });
      const stop = (event: Event) => {
        if ((event.target as Element).closest('.taken')) event.stopImmediatePropagation();
      };
      host.addEventListener('click', stop, { capture: true });
      // The design system keeps the date as 2027-01-14 in a field of its own, beside the one that is typed in
      const value = host.querySelector<HTMLInputElement>('.date-picker__internal-input')!;
      value.addEventListener('change', () => this.picked.emit(value.value));
      destroyed.onDestroy(() => {
        drawn.disconnect();
        datePicker.off(host);
      });
    });
    effect(() => this.crossOut());
  }

  private crossOut(): void {
    const taken = this.taken();
    for (const day of this.host.querySelectorAll<HTMLElement>('button[data-value]')) {
      const full = taken.includes(day.dataset['value']!);
      if (full === day.classList.contains('taken')) continue;
      day.classList.toggle('taken', full);
      day.setAttribute('aria-disabled', String(full));
      const label = day.getAttribute('aria-label')!.replace(', optaget', '');
      day.setAttribute('aria-label', full ? `${label}, optaget` : label);
    }
  }

  clear(): void {
    const typed = this.host.querySelector<HTMLInputElement>('.date-picker__external-input')!;
    typed.value = '';
    typed.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
