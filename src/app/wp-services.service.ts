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


  // postComment(commentData: { post: number; author_name: string; author_email: string; content: string }): Observable<any> {
  //   const headers = new HttpHeaders({
  //     'Content-Type': 'application/json'
  //     // If you had a JWT token, you'd add it here:
  //     // 'Authorization': `Bearer YOUR_JWT_TOKEN_HERE`
  //   });

  //   return this.http.post<any>(`${this.backendUrl}/comments`, commentData, { headers: headers });
  // }
}