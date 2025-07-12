import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class WpServicesService {
  private backendUrl = "https://company.companyprofile.online//wp-json/wp/v2"

  constructor(public http: HttpClient) { }

  getPosts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.backendUrl}/posts?_embed`);
  }

  getPostById(id: number): Observable<any> {
    return this.http.get<any>(`${this.backendUrl}/posts/${id}?_embed`);
  }

  getCategories(): Observable<any[]> {
    return this.http.get<any[]>(`${this.backendUrl}/categories`);
  }

  getPostsByCategory(categoryId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.backendUrl}/posts?categories=${categoryId}&_embed`);
  }

  getCategoryById(id: number): Observable<any> {
    return this.http.get<any>(`${this.backendUrl}/categories/${id}`);
  }


  postComment(commentData: { post: number; author_name: string; author_email: string; content: string }): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
      // If you had a JWT token, you'd add it here:
      // 'Authorization': `Bearer YOUR_JWT_TOKEN_HERE`
    });

    return this.http.post<any>(`${this.backendUrl}/comments`, commentData, { headers: headers });
  }
}