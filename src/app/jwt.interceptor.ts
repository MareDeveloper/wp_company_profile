import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable()
export class JwtInterceptor implements HttpInterceptor {

  constructor(private authService: AuthService) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.authService.getToken();

    const wordpressApiBase = 'https://company.companyprofile.online/wp-json/'
    const isRegistrationEndpoint = request.url === `${wordpressApiBase}wp/v2/users`;

    // Check if token exists and if the request is to your backend URL
    // This prevents sending your JWT token to external APIs inadvertently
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
