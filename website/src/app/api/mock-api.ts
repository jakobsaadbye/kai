import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { delay, Observable, of, switchMap, throwError, timer } from 'rxjs';
import { Api, UserView, WishView } from './generated';

/**
 * Answers from memory, so the website runs without the service. Any email signs in, with the PIN 1234. Every other wish
 * has a free time.
 */
@Injectable()
export class MockApi extends Api {
  private user: UserView | null = null;
  private wishes: WishView[] = [];
  private nextId = 1;

  private ok<T>(value: T): Observable<T> {
    return of(structuredClone(value)).pipe(delay(60));
  }

  private fail(status: number, tag: string, message: string): Observable<never> {
    const err = new HttpErrorResponse({ status, error: { error: { tag, message } } });
    return timer(60).pipe(switchMap(() => throwError(() => err)));
  }

  getMe(): Observable<UserView> {
    return this.user
      ? this.ok(this.user)
      : this.fail(401, 'web.Unauthorized', 'Du er ikke logget ind');
  }

  signIn({ email, pin }: { email: string; pin: string }): Observable<UserView> {
    if (pin !== '1234')
      return this.fail(401, 'web.Unauthorized', 'E-mail eller pinkode er forkert');
    this.user = { email };
    return this.ok(this.user);
  }

  signOut(): Observable<void> {
    this.user = null;
    return this.ok(undefined);
  }

  getWishes(): Observable<WishView[]> {
    const key = (w: WishView) => `${w.day} ${w.fromTime}`;
    return this.ok([...this.wishes].sort((a, b) => key(a).localeCompare(key(b))));
  }

  createWish(wish: { day: string; fromTime: string; toTime: string }): Observable<WishView> {
    const same = (w: WishView) =>
      w.day === wish.day && w.fromTime === wish.fromTime && w.toTime === wish.toTime;
    if (this.wishes.some(same)) return this.fail(409, 'web.Conflict', 'Du har allerede det ønske');
    const made = { id: this.nextId++, ...wish, freeTimes: this.nextId % 2 ? [wish.fromTime] : [] };
    this.wishes.push(made);
    return this.ok(made);
  }

  deleteWish({ id }: { id: number }): Observable<void> {
    this.wishes = this.wishes.filter((w) => w.id !== id);
    return this.ok(undefined);
  }
}
