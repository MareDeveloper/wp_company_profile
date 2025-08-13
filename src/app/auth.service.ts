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

  constructor(private http: HttpClient, private router: Router) {
    const storedToken = this.getToken();
    if (storedToken) {
      this.currentUserSubject = new BehaviorSubject<any | null>({ token: storedToken });
    } else {
      this.currentUserSubject = new BehaviorSubject<any | null>(null);
    }

    this.extractUserRole();
  }

  private hasToken(): boolean {
    return !!this.getToken();
  }

  private saveToken(token: string, remember: boolean): void {
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem('jwt_token', token);
    storage.setItem('lastActivity', Date.now().toString());
    this.loggedIn.next(true);
  }

  private removeToken(): void {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('lastActivity');
    sessionStorage.removeItem('jwt_token');
    sessionStorage.removeItem('lastActivity');
    this.loggedIn.next(false);
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token');
  }

  canCreateProfile(): boolean {
    return this.currentUserRole === 'profile_creator';
  }

  isLoggedIn(): Observable<boolean> {
    return this.loggedIn.asObservable();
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

        console.log('Login successful, token saved:', response.token);
      }),
      catchError(error => {
        console.error('Login error:', error);
        this.removeToken();
        return throwError(error);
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
