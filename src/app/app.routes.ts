import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  {
    path: 'dashboards',
    canActivate: [authGuard],
    loadChildren: () => import('./dashboards/dashboards.routes').then(m => m.DASHBOARD_ROUTES)
  },
  // Catch all route - redirect to login
  { path: '**', redirectTo: 'login' }
];
