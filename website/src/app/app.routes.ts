import { Routes } from '@angular/router';
import { signedIn } from './auth/guard';
import { Login } from './pages/login/login';

export const routes: Routes = [
  { path: 'login', title: 'Log ind · Kai+', component: Login },
  {
    path: '',
    pathMatch: 'full',
    title: 'Dine ønsker · Kai+',
    canActivate: [signedIn],
    loadComponent: () => import('./pages/wishes/wishes').then((m) => m.Wishes),
  },
  { path: '**', redirectTo: '' },
];
