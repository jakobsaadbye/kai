import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { failureText } from '../../api/errors';
import { Auth } from '../../auth/auth';

/** Log ind with the email and PIN of a Computicket profile. */
@Component({
  selector: 'app-login',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(Auth);

  protected readonly email = signal('');
  protected readonly pin = signal('');
  protected readonly busy = signal(false);
  protected readonly failure = signal('');

  protected async signIn(): Promise<void> {
    if (this.busy()) return;
    if (!this.email().trim() || !this.pin()) {
      this.failure.set('Udfyld både e-mail og pinkode');
      return;
    }
    this.busy.set(true);
    this.failure.set('');
    try {
      await this.auth.signIn(this.email(), this.pin());
    } catch (err) {
      this.failure.set(failureText(err));
      this.pin.set('');
    } finally {
      this.busy.set(false);
    }
  }
}
