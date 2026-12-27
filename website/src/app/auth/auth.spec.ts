import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { failureText } from '../api/errors';
import { Api, HttpApi } from '../api/generated';
import { signedOut } from '../api/provide-api';
import { signedIn } from './guard';

@Component({ template: '' })
class Page {}

const UNAUTHORIZED = { error: { tag: 'web.Unauthorized', message: 'Du er ikke logget ind' } };

function setup() {
  TestBed.configureTestingModule({
    providers: [
      { provide: Api, useClass: HttpApi },
      provideHttpClient(withInterceptors([signedOut])),
      provideHttpClientTesting(),
      provideRouter([
        { path: 'login', component: Page },
        { path: '', pathMatch: 'full', component: Page, canActivate: [signedIn] },
      ]),
    ],
  });
  return {
    api: TestBed.inject(Api),
    http: TestBed.inject(HttpTestingController),
    router: TestBed.inject(Router),
  };
}

const settle = () => new Promise((r) => setTimeout(r));

describe('Signing in', () => {
  it('is asked for when nobody is signed in', async () => {
    const { http, router } = setup();
    const done = router.navigateByUrl('/');
    await settle();
    http.expectOne('/rpc/getMe').flush(UNAUTHORIZED, { status: 401, statusText: '' });
    await done;
    expect(router.url).toBe('/login');
  });

  it('is asked for again when the session ended', async () => {
    const { api, http, router } = setup();
    const done = router.navigateByUrl('/');
    await settle();
    http.expectOne('/rpc/getMe').flush({ result: { email: 'eva@example.dk', name: 'Eva' } });
    await done;
    expect(router.url).toBe('/');

    const watches = firstValueFrom(api.getWatches()).catch((err: unknown) => failureText(err));
    http.expectOne('/rpc/getWatches').flush(UNAUTHORIZED, { status: 401, statusText: '' });
    expect(await watches).toBe('Du er ikke logget ind');
    await settle();
    expect(router.url).toBe('/login');
  });
});

describe('failureText', () => {
  it('keeps the details of a failure in the service from the user', async () => {
    const { api, http } = setup();
    const watches = firstValueFrom(api.getWatches()).catch((err: unknown) => failureText(err));
    http
      .expectOne('/rpc/getWatches')
      .flush({ error: { tag: 'x', message: 'sql' } }, { status: 500, statusText: '' });
    expect(await watches).toContain('Prøv igen om lidt');
  });
});
