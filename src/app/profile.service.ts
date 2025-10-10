import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private apiUrl = 'https://cp.markodjokic.com/wp-json/wp/v2';
  
  constructor(private http: HttpClient, private auth: AuthService) { }

  // createProfileBasic(data: any): Observable<any> {
  // const headers = new HttpHeaders({
  //     'Content-Type': 'application/json',
  //     Authorization: `Bearer ${this.auth.getToken()}`
  //   });

  //   const body = {
  //     title: `Company name: ${data.company_name}`,
  //     content: `
  //       <p><strong>Profil:</strong> ${data.company_profile_type}</p>
  //       <p><strong>Država:</strong> ${data.company_country}</p>
  //       <p><strong>Ime:</strong> ${data.company_first_name}</p>
  //       <p><strong>Prezime:</strong> ${data.company_last_name}</p>
  //       <p><strong>Telefon:</strong> ${data.company_phone}</p>
  //       <p><strong>Adresa:</strong> ${data.company_address}</p>
  //       <p><strong>Grad:</strong> ${data.company_city}</p>
  //       <p><strong>Email:</strong> ${data.company_email}</p>
  //       <p><strong>PIB:</strong> ${data.company_pib}</p>
  //       <p><strong>O nama:</strong> ${data.company_about}</p>
  //       <p><strong>Nudi:</strong> ${data.company_offers}</p>
  //       <p><strong>Kupuje:</strong> ${data.company_buying}</p>
  //       <p><strong>Vebsajt:</strong> ${data.company_website}</p>
  //       <p><strong>Kategorija:</strong> ${data.company_category}</p>
  //       <p><strong>Cover slika:</strong> ${data.company_cover_id}</p>
  //       <p><strong>Logo:</strong> ${data.company_logo_id}</p>
  //     `,
  //     status: 'pending',
  //     acf: {
  //       countrySelected: data.company_country,
  //       company_name: data.company_name,
  //       company_first_name: data.company_first_name,
  //       company_last_name: data.company_last_name,
  //       company_phone: data.company_phone?.toString(),
  //       company_address: data.company_address,
  //       company_city: data.company_city,
  //       company_email: data.company_email,
  //       company_pib: data.company_pib,
  //       company_about: data.company_about,
  //       company_offers: data.company_offers,
  //       company_buying: data.company_buying,
  //       company_website2: data.company_website?.toString(),
  //       company_category: data.company_category,
  //       profile_type: data.company_profile_type,
  //       company_logo: data.company_logo_id,
  //       cover_image: data.company_cover_id
  //     }
  //   };

  //   // return this.http.post(`${this.apiUrl}/basic_profile`, body, { headers });
  //   return this.http.post(
  //     this.apiUrl.replace('/wp/v2', '') + '/custom/v1/create-profile',
  //     body,
  //     { headers }
  //   );
  // }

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
  /**
   * Create a profile in the selected custom post type (basic_profile, standard_profile, premium_profile) with status 'pending'.
   * @param data - All form data, including ACF/meta fields and type
   * @returns Observable<any>
   *
   * Example usage:
   *   this.profileService.createProfileCustom({
   *     profile_type: 'basic_profile',
   *     company_name: 'Test',
   *     acf_fields: { ... },
   *     meta: { ... }
   *   })
   */
  createProfileCustom(data: any): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.auth.getToken()}`
    });

    // Endpoint expects: profile_type, company_name, acf_fields, meta
    return this.http.post(
      this.apiUrl.replace('/wp/v2', '') + '/custom/v1/create-profile',
      data,
      { headers }
    );
  }
}
