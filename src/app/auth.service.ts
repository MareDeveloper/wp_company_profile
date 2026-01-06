import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, map, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';

interface AuthResponse {
  token: string;
  user_display_name: string;
  user_email: string;
  // user_nicename: string;
  user_pib: number
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private jwtBackendUrl = "https://cp.markodjokic.com/";
  private loggedIn = new BehaviorSubject<boolean>(this.hasToken());
  private currentUserSubject: BehaviorSubject<any | null>;
  currentUserRole: string | null = null;
  
  // Session management
  private readonly INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes in milliseconds
  private readonly TOKEN_REFRESH_INTERVAL = 15 * 60 * 1000; // Refresh token every 15 minutes if user is active
  private inactivityTimer: any = null;
  private tokenRefreshTimer: any = null;

  constructor(private http: HttpClient, private router: Router) {
    const storedToken = this.getToken();
    if (storedToken) {
      this.currentUserSubject = new BehaviorSubject<any | null>({ token: storedToken });
      this.checkSessionValidity(); // Check if session is still valid
    } else {
      this.currentUserSubject = new BehaviorSubject<any | null>(null);
    }

    this.extractUserRole();
    this.initializeActivityTracking();
  }

  private hasToken(): boolean {
    return !!this.getToken();
  }

  private saveToken(token: string, remember: boolean): void {
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem('jwt_token', token);
    storage.setItem('lastActivity', Date.now().toString());
    storage.setItem('rememberMe', remember.toString());
    this.loggedIn.next(true);
    this.startInactivityTimer();
  }

  removeToken(): void {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('lastActivity');
    localStorage.removeItem('rememberMe');
    sessionStorage.removeItem('jwt_token');
    sessionStorage.removeItem('lastActivity');
    sessionStorage.removeItem('rememberMe');
    this.loggedIn.next(false);
    this.currentUserSubject.next(null);
    this.stopInactivityTimer();
    this.stopTokenRefreshTimer();
  }

  getToken(): string | null {
    return localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token');
  }
  
  private getLastActivity(): number | null {
    const lastActivity = localStorage.getItem('lastActivity') || sessionStorage.getItem('lastActivity');
    return lastActivity ? parseInt(lastActivity, 10) : null;
  }
  
  private updateLastActivity(): void {
    const token = this.getToken();
    if (!token) return;
    
    const rememberMe = localStorage.getItem('rememberMe') === 'true' || 
                       sessionStorage.getItem('rememberMe') === 'true';
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('lastActivity', Date.now().toString());
  }
  
  private checkSessionValidity(): void {
    const token = this.getToken();
    if (!token) {
      this.removeToken();
      return;
    }
    
    // Check if token is expired
    if (this.isTokenExpired(token)) {
      console.log('Token expired, logging out');
      this.logout();
      return;
    }
    
    // Check inactivity timeout
    const lastActivity = this.getLastActivity();
    if (lastActivity) {
      const timeSinceLastActivity = Date.now() - lastActivity;
      if (timeSinceLastActivity > this.INACTIVITY_TIMEOUT) {
        console.log('Session expired due to inactivity');
        this.logout();
        return;
      }
    }
    
    // Session is valid, update last activity
    this.updateLastActivity();
  }
  
  private initializeActivityTracking(): void {
    if (!this.isLoggedIn()) return;
    
    // Track user activity
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    
    events.forEach(event => {
      document.addEventListener(event, () => {
        if (this.getToken()) {
          this.updateLastActivity();
          this.resetInactivityTimer();
        }
      }, true);
    });
    
    // Start initial timers
    this.startInactivityTimer();
    this.startTokenRefreshTimer();
  }
  
  private startTokenRefreshTimer(): void {
    this.stopTokenRefreshTimer();
    
    // Refresh token periodically if user is active
    this.tokenRefreshTimer = setInterval(() => {
      const lastActivity = this.getLastActivity();
      if (!lastActivity) return;
      
      const timeSinceLastActivity = Date.now() - lastActivity;
      
      // Only refresh if user has been active in the last 5 minutes
      if (timeSinceLastActivity < 5 * 60 * 1000) {
        console.log('User is active, refreshing token...');
        this.refreshToken().subscribe({
          next: (response) => {
            console.log('Token refreshed successfully');
          },
          error: (error) => {
            console.error('Failed to refresh token:', error);
            if (error.status === 401) {
              this.logout();
            }
          }
        });
      }
    }, this.TOKEN_REFRESH_INTERVAL);
  }
  
  private stopTokenRefreshTimer(): void {
    if (this.tokenRefreshTimer) {
      clearInterval(this.tokenRefreshTimer);
      this.tokenRefreshTimer = null;
    }
  }
  
  private startInactivityTimer(): void {
    this.stopInactivityTimer();
    
    this.inactivityTimer = setInterval(() => {
      const lastActivity = this.getLastActivity();
      if (lastActivity) {
        const timeSinceLastActivity = Date.now() - lastActivity;
        
        if (timeSinceLastActivity > this.INACTIVITY_TIMEOUT) {
          console.log('Logging out due to inactivity');
          this.logout();
        }
      }
    }, 60000); // Check every minute
  }
  
  private stopInactivityTimer(): void {
    if (this.inactivityTimer) {
      clearInterval(this.inactivityTimer);
      this.inactivityTimer = null;
    }
  }
  
  private resetInactivityTimer(): void {
    this.startInactivityTimer();
  }

  canCreateProfile(): boolean {
    return this.currentUserRole === 'profile_creator';
  }

  isLoggedIn(): Observable<boolean> {
    return this.loggedIn.asObservable();
  }
  
  /**
   * Validate current session
   * Checks token expiration and inactivity timeout
   * Public method to be called from components
   */
  validateSession(): void {
    this.checkSessionValidity();
  }
  
  /**
   * Get remaining time before session expires due to inactivity
   * Returns time in milliseconds, or null if not logged in
   */
  getRemainingSessionTime(): number | null {
    const lastActivity = this.getLastActivity();
    if (!lastActivity || !this.getToken()) return null;
    
    const timeSinceLastActivity = Date.now() - lastActivity;
    const remainingTime = this.INACTIVITY_TIMEOUT - timeSinceLastActivity;
    
    return remainingTime > 0 ? remainingTime : 0;
  }
  
  /**
   * Check if user has been inactive for a certain percentage of timeout
   * Useful for showing warnings
   */
  isNearingTimeout(percentage: number = 0.8): boolean {
    const remaining = this.getRemainingSessionTime();
    if (remaining === null) return false;
    
    return remaining < (this.INACTIVITY_TIMEOUT * (1 - percentage));
  }

  getUserRole(): Observable<any> {
    return this.http.get<any>(`${this.jwtBackendUrl}/wp-json/custom/v1/me`, {
      headers: {
        Authorization: `Bearer ${this.getToken()}`
      }
    });
  }


  extractUserRole() {
      const token = this.getToken();
      if (!token) {
        this.currentUserRole = null;
        return;
      }
      else {
        this.getUserRole().subscribe(userData => {
          this.currentUserRole = userData.roles?.[0] || '';
          console.log('Extracted role:', this.currentUserRole);
        })
      }
  }



  login(username: string, password: string, remember: boolean): Observable<AuthResponse> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post<AuthResponse>(
      `${this.jwtBackendUrl}wp-json/jwt-auth/v1/token`,
      { username, password },
      { headers }
    ).pipe(
      tap(response => {
        const decoded: any = jwtDecode(response.token);
        if (decoded.roles && decoded.roles.length) {
          this.currentUserRole = decoded.roles[0];
        }

        this.saveToken(response.token, remember);
        this.currentUserSubject.next({
          token: response.token,
          displayName: response.user_display_name,
          email: response.user_email,
          userPib: response.user_pib
        });

        // Start token refresh timer after successful login
        this.startTokenRefreshTimer();

        console.log('Login successful, token saved:', response.token);
      }),
      catchError(error => {
        console.error('Login error:', error);
        this.removeToken();
        return throwError(error);
      })
    );
  }

  /**
   * Refresh the JWT token
   * Called automatically when user is active
   */
  refreshToken(): Observable<AuthResponse> {
    const token = this.getToken();
    if (!token) {
      return throwError(() => new Error('No token available'));
    }

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });

    return this.http.post<AuthResponse>(
      `${this.jwtBackendUrl}wp-json/jwt-auth/v1/token/refresh`,
      {},
      { headers }
    ).pipe(
      tap(response => {
        if (response.token) {
          const rememberMe = localStorage.getItem('rememberMe') === 'true' || 
                           sessionStorage.getItem('rememberMe') === 'true';
          this.saveToken(response.token, rememberMe);
          
          this.currentUserSubject.next({
            token: response.token,
            displayName: response.user_display_name,
            email: response.user_email,
            userPib: response.user_pib
          });
          
          console.log('Token refreshed successfully');
        }
      }),
      catchError(error => {
        console.error('Token refresh error:', error);
        return throwError(() => error);
      })
    );
  }

  logout(): void {
    this.removeToken();
    this.router.navigate(['/']);
  }

  register(
  username: string,
  email: string,
  password: string,
  isPhysical: boolean,
  pib?: string
  ): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post<any>(`${this.jwtBackendUrl}/wp-json/custom/v1/register`, {
      username,
      email,
      password,
      is_physical_person: isPhysical,
      pib: pib || null
      }, { headers }).pipe(
        tap(response => console.log('Registration successful:', response)),
        catchError(error => {
          console.error('Registration error:', error);
          return throwError(() => error);
        })
      );
  }

  forgotPassword(email: string) {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.http.post<any>(
      `${this.jwtBackendUrl}/wp-json/custom/v1/forgot-password`,
      { email },
      { headers }
    );
  }

  resetPassword(login: string, key: string, new_password: string) {
    return this.http.post<any>(`${this.jwtBackendUrl}/wp-json/custom/v1/reset-password`, {
      login, key, new_password
    });
  }

  isTokenExpired(token: string): boolean {
    if (!token) return true;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp * 1000;
      return Date.now() > exp;
    } catch (e) {
      console.error('Invalid token format:', e);
      return true;
    }
  }
}
