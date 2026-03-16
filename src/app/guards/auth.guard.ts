import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Auth Guard - Protects routes from unauthenticated access
 * 
 * Usage in routes:
 * { 
 *   path: 'dashboard', 
 *   canActivate: [authGuard],
 *   component: DashboardComponent 
 * }
 */
export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  // User is not logged in, redirect to login page
  // Store the attempted URL for redirecting after login
  sessionStorage.setItem('redirectUrl', state.url);
  
  router.navigate(['/login']);
  return false;
};

/**
 * Guest Guard - Protects routes from authenticated users
 * (e.g., redirect to dashboard if already logged in)
 */
export const guestGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    return true;
  }

  // User is already logged in, redirect to dashboard
  router.navigate(['/dashboards']);
  return false;
};

