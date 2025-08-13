import { Injectable, Injector } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  // private authService: AuthService | null = null;

  constructor(private injector: Injector) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // if (!this.authService) {
    //   this.authService = this.injector.get(AuthService);
    // }
    const token = localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token');

    // const token = this.authService.getToken();

    const wordpressApiBase = 'https://cp.markodjokic.com/wp-json/';
    const isRegistrationEndpoint = request.url === `${wordpressApiBase}wp/v2/users`;

    if (token && request.url.startsWith(wordpressApiBase) && !isRegistrationEndpoint) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    return next.handle(request);
  }
}
