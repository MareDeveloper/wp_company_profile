import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { HTTP_INTERCEPTORS, HttpClient, HttpRequest } from '@angular/common/http';
import { JwtInterceptor } from './jwt.interceptor'; // Adjust the path
import { AuthService } from './auth.service'; // Adjust the path
import { of } from 'rxjs'; // For creating mock observables

describe('JwtInterceptor', () => {
  let interceptor: JwtInterceptor; // Although we don't directly instantiate it here
  let authService: AuthService;
  let httpClient: HttpClient;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule // Provides HttpClient and HttpTestingController
      ],
      providers: [
        AuthService, // Provide your AuthService, potentially as a mock
        {
          provide: AuthService, // Mock AuthService
          useValue: {
            getToken: jasmine.createSpy('getToken').and.returnValue('test-jwt-token'), // Mock getToken
            // If your interceptor uses other methods of AuthService, mock them too
          }
        },
        {
          provide: HTTP_INTERCEPTORS, // This token tells Angular to use your interceptor
          useClass: JwtInterceptor,
          multi: true // Essential for interceptors
        }
      ]
    });

    authService = TestBed.inject(AuthService); // Get the mocked AuthService
    httpClient = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
    // You don't directly inject JwtInterceptor itself usually
  });

  afterEach(() => {
    httpTestingController.verify(); // Ensure that no outstanding requests are
                                    // made and that all expected requests are flushed
  });

  it('should add an Authorization header if a token exists and the URL matches', () => {
    const testUrl = 'https://company.companyprofile.online/wp-json/wp/v2/posts';
    const mockResponse = { data: 'test' };

    // 1. Make an HTTP request using the HttpClient (which will go through the interceptor)
    httpClient.get(testUrl).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    // 2. Expect a request to have been made through the HttpTestingController
    const req = httpTestingController.expectOne(testUrl);

    // 3. Assert that the request has the expected Authorization header
    expect(req.request.headers.has('Authorization')).toBeTruthy();
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-jwt-token');

    // 4. Flush the request to complete the Observable
    req.flush(mockResponse);
  });

  it('should NOT add an Authorization header if no token exists', () => {
    // Make sure getToken returns null or undefined
    (authService.getToken as jasmine.Spy).and.returnValue(null);

    const testUrl = 'https://company.companyprofile.online/wp-json/wp/v2/posts';
    const mockResponse = { data: 'test' };

    httpClient.get(testUrl).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpTestingController.expectOne(testUrl);

    expect(req.request.headers.has('Authorization')).toBeFalsy();

    req.flush(mockResponse);
  });

  it('should NOT add an Authorization header for external URLs', () => {
    // Token exists, but URL is external
    const externalUrl = 'https://api.external.com/data';
    const mockResponse = { data: 'external' };

    httpClient.get(externalUrl).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpTestingController.expectOne(externalUrl);

    expect(req.request.headers.has('Authorization')).toBeFalsy();

    req.flush(mockResponse);
  });
});