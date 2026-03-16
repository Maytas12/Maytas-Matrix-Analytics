import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly USER_ID_KEY = 'userId';
  private readonly USER_NAME_KEY = 'userName';
  private readonly USER_ROLE_KEY = 'userRole';

  constructor(private router: Router) {}

  /**
   * Check if user is logged in
   * Returns true if userId exists in localStorage
   */
  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.USER_ID_KEY);
  }

  /**
   * Get current user ID
   */
  getUserId(): string | null {
    return localStorage.getItem(this.USER_ID_KEY);
  }

  /**
   * Get current user name
   */
  getUserName(): string | null {
    return localStorage.getItem(this.USER_NAME_KEY);
  }

  /**
   * Get current user role
   */
  getUserRole(): string | null {
    return localStorage.getItem(this.USER_ROLE_KEY);
  }

  /**
   * Store user data after successful login
   */
  setUser(userId: string, userName: string, role: string): void {
    localStorage.setItem(this.USER_ID_KEY, userId);
    localStorage.setItem(this.USER_NAME_KEY, userName);
    localStorage.setItem(this.USER_ROLE_KEY, role);
  }

  /**
   * Clear all user data (logout)
   */
  logout(): void {
    localStorage.removeItem(this.USER_ID_KEY);
    localStorage.removeItem(this.USER_NAME_KEY);
    localStorage.removeItem(this.USER_ROLE_KEY);
    this.router.navigate(['/login']);
  }

  /**
   * Redirect to login page
   */
  redirectToLogin(): void {
    this.router.navigate(['/login']);
  }
}

