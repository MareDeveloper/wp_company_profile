import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class WpServicesService {
  private backendUrlCompaniesApi = "https://cp.markodjokic.com/wp-json/custom/v1"

  constructor(public http: HttpClient) { }

  /**
   * Fetch all companies from custom post types (basic, standard, premium)
   */
  getAllCompanies(): Observable<any[]> {
    return this.http.get<any[]>(`${this.backendUrlCompaniesApi}/companies`);
  }

  /**
   * Fetch a specific company by ID
   * @param id - Company post ID
   */
  getCompanyById(id: string | number): Observable<any> {
    // Add timestamp to prevent caching issues
    const timestamp = new Date().getTime();
    return this.http.get<any>(`${this.backendUrlCompaniesApi}/company/${id}?_t=${timestamp}`);
  }

  /**
   * Fetch user's own profiles (requires authentication)
   * @param token - JWT token for authentication
   */
  getUserProfiles(token: string): Observable<any[]> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.get<any[]>(`${this.backendUrlCompaniesApi}/user-profiles`, { headers });
  } 

  /**
   * Send cooperation request to company owner
   * @param companyId - Target company ID
   * @param token - JWT token for authentication
   */
  sendCooperationRequest(companyId: number, token: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    
    const body = {
      company_id: companyId
    };
    
    return this.http.post<any>(`${this.backendUrlCompaniesApi}/cooperation-request`, body, { headers });
  }

  /**
   * Send contact message to company
   * @param messageData - Contact form data
   * @param token - JWT token for authentication
   */
  sendContactMessage(messageData: {
    company_id: number;
    sender_name: string;
    sender_email: string;
    sender_phone: string;
    contact_date: string;
    message: string;
  }, token: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    
    return this.http.post<any>(`${this.backendUrlCompaniesApi}/send-contact-message`, messageData, { headers });
  }

  // postComment(commentData: { post: number; author_name: string; author_email: string; content: string }): Observable<any> {
  //   const headers = new HttpHeaders({
  //     'Content-Type': 'application/json'
  //     // If you had a JWT token, you'd add it here:
  //     // 'Authorization': `Bearer YOUR_JWT_TOKEN_HERE`
  //   });

  //   return this.http.post<any>(`${this.backendUrl}/comments`, commentData, { headers });
  // }
}