import { Routes } from '@angular/router';
import { signedIn } from './auth/guard';
import { Login } from './pages/login/login';

export const routes: Routes = [
  { path: 'login', title: 'Log ind · Kai+', component: Login },
  {
    path: '',
    pathMatch: 'full',
    title: 'Din overvågningsliste · Kai+',
    canActivate: [signedIn],
    loadComponent: () => import('./pages/watches/watches').then((m) => m.Watches),
  },
  { path: '**', redirectTo: '' },
];
