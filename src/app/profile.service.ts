import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private apiUrl = 'https://company.companyprofile.online/wp-json/wp/v2';
  
  constructor(private http: HttpClient, private auth: AuthService) { }

  createProfileBasic(data: any): Observable<any> {
  const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.auth.getToken()}`
    });

    const body = {
      title: data.company_name,
      content: data.company_about,
      status: 'publish',
      acf: {
        countrySelected: data.company_country,
        company_name: data.company_name,
        company_first_name: data.company_first_name,
        company_last_name: data.company_last_name,
        company_phone: data.company_phone?.toString(),
        company_address: data.company_address,
        company_city: data.company_city,
        company_email: data.company_email,
        company_pib: data.company_pib,
        company_about: data.company_about,
        company_offers: data.company_offers,
        company_buying: data.company_buying,
        company_website: data.company_website,
        company_category: data.company_category,
        profile_type: data.company_profile_type
      }
    };

    return this.http.post(`${this.apiUrl}/basic_profile`, body, { headers });
  }

  uploadMedia(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name);

    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.auth.getToken()}`
    });

    return this.http.post(`${this.apiUrl.replace('/wp/v2', '')}/wp/v2/media`, formData, {
      headers,
    });
  }
}
