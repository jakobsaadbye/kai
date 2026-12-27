import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { delay, Observable, of, switchMap, throwError, timer } from 'rxjs';
import { Api, OpenDay, TimesView, UserView, WatchView } from './generated';

const USUAL = [
  { startTime: '07:00', endTime: '09:00' },
  { startTime: '09:30', endTime: '11:30' },
  { startTime: '14:20', endTime: '16:20' },
  { startTime: '16:40', endTime: '18:40' },
  { startTime: '19:00', endTime: '21:00' },
];

/** The day some days from now, e.g 2027-01-14. */
const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/**
 * Answers from memory, so the website runs without the service. Any email signs in, with the PIN 1234. KAI has opened
 * the next three days and one a week later. Only the third day has free spots, at 16:40, and is watched already.
 */
@Injectable()
export class MockApi extends Api {
  private user: UserView | null = null;
  private readonly watched = new Map([[inDays(3), ['16:40']]]);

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
    this.user = { email, name: 'Eva Eksempel' };
    return this.ok(this.user);
  }

  signOut(): Observable<void> {
    this.user = null;
    return this.ok(undefined);
  }

  private openDays(): OpenDay[] {
    return [1, 2, 3, 10].map((days) => ({
      day: inDays(days),
      times: USUAL.map((t) => ({
        ...t,
        freeSpots: days === 3 && t.startTime === '16:40' ? 2 : 0,
      })),
    }));
  }

  getTimes(): Observable<TimesView> {
    return this.ok({ usual: USUAL, open: this.openDays() });
  }

  getWatches(): Observable<WatchView[]> {
    const days = [...this.watched].sort(([a], [b]) => a.localeCompare(b));
    return this.ok(
      days.map(([day, startTimes]) => {
        const open = this.openDays().find((o) => o.day === day)?.times ?? [];
        const free = open.filter((t) => t.freeSpots && startTimes.includes(t.startTime));
        return { day, startTimes, freeTimes: free.map((t) => t.startTime) };
      }),
    );
  }

  saveWatch({ day, startTimes }: { day: string; startTimes: string[] }): Observable<void> {
    if (startTimes.length) this.watched.set(day, [...startTimes].sort());
    else this.watched.delete(day);
    return this.ok(undefined);
  }
}
