import { HttpInterceptorFn } from '@angular/common/http';
import { inject, Provider } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { isSignedOut } from './errors';
import { Api, HttpApi } from './generated';
import { MockApi } from './mock-api';

export function provideApi(): Provider {
  return { provide: Api, useClass: USE_MOCK_API ? MockApi : HttpApi };
}

/** A session that ended sends the user to the login page. The guard does it for getMe, and the login page shows its own. */
export const signedOut: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  return next(req).pipe(
    catchError((err: unknown) => {
      const own = req.url.endsWith('/getMe') || req.url.endsWith('/signIn');
      if (isSignedOut(err) && !own) void router.navigateByUrl('/login');
      return throwError(() => err);
    }),
  );
};
