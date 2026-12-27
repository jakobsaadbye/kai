import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { datePicker } from 'dkfds';

/**
 * The date picker of Det Fælles Designsystem: a field to type 14/01/2027 in, and a calendar.
 *
 *     <app-date-picker inputId="day" [min]="today" (picked)="day.set($event)" />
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
  readonly picked = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const host = this.host;
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      datePicker.on(host);
      // The design system keeps the date as 2027-01-14 in a field of its own, beside the one that is typed in
      const value = host.querySelector<HTMLInputElement>('.date-picker__internal-input')!;
      value.addEventListener('change', () => this.picked.emit(value.value));
      destroyed.onDestroy(() => datePicker.off(host));
    });
  }

  clear(): void {
    const typed = this.host.querySelector<HTMLInputElement>('.date-picker__external-input')!;
    typed.value = '';
    typed.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
