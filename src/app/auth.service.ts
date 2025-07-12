import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Router } from '@angular/router';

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

  // Ensure this is your WordPress base URL, not the wp/v2 endpoint
  private jwtBackendUrl = "https://company.companyprofile.online";
  private loggedIn = new BehaviorSubject<boolean>(this.hasToken());
  private currentUserSubject: BehaviorSubject<any | null>;

  constructor(private http: HttpClient, private router: Router) {
    const storedToken = localStorage.getItem('jwt_token');
    if (storedToken) {
      this.currentUserSubject = new BehaviorSubject<any | null>({ token: storedToken });
    } else {
      this.currentUserSubject = new BehaviorSubject<any | null>(null);
    }
  }

  private hasToken(): boolean {
    return !!localStorage.getItem('jwt_token');
  }

  private saveToken(token: string): void {
    localStorage.setItem('jwt_token', token);
    this.loggedIn.next(true);
  }

  private removeToken(): void {
    localStorage.removeItem('jwt_token');
    this.loggedIn.next(false);
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem('jwt_token');
  }

  isLoggedIn(): Observable<boolean> {
    return this.loggedIn.asObservable();
  }

  getCurrentUser(): Observable<any | null> {
    return this.currentUserSubject.asObservable();
  }

  login(username: string, password: string): Observable<AuthResponse> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.http.post<AuthResponse>(`${this.jwtBackendUrl}/wp-json/jwt-auth/v1/token`, { username, password }, { headers })
      .pipe(
        tap(response => {
          this.saveToken(response.token);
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
    this.router.navigate(['/login']);
  }

  register(username: string, email: string, password: string, pib: number): Observable<any> {
  const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
  return this.http.post<any>(`${this.jwtBackendUrl}/wp-json/custom/v1/register`, {
    username, email, password, pib
  }, { headers }).pipe(
    tap(response => {
      console.log('Registration successful:', response);
    }),
    catchError(error => {
      console.error('Registration error:', error);
      return throwError(error);
    })
  );
}
}
