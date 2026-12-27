import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { isSignedOut } from '../api/errors';
import { Api, UserView } from '../api/generated';

/** Who is signed in. The session itself is an HttpOnly cookie that only the service reads. */
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  readonly user = signal<UserView | null>(null);

  /** The signed-in user, asked of the service the first time. null when nobody is. */
  async load(): Promise<UserView | null> {
    if (!this.user()) {
      try {
        this.user.set(await firstValueFrom(this.api.getMe()));
      } catch (err) {
        if (!isSignedOut(err)) console.error(err);
      }
    }
    return this.user();
  }

  async signIn(email: string, pin: string): Promise<void> {
    this.user.set(await firstValueFrom(this.api.signIn({ email, pin })));
    await this.router.navigateByUrl('/');
  }

  async signOut(): Promise<void> {
    await firstValueFrom(this.api.signOut());
    this.user.set(null);
    await this.router.navigateByUrl('/login');
  }
}
