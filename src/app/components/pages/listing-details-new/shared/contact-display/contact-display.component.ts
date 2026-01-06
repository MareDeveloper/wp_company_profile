import { Component, Input, OnInit } from '@angular/core';
import { CompanyData, UserData } from '../../container/listing-details-container.component';
import { ProfileFeatures } from '../../services/profile-features.service';

@Component({
  selector: 'app-contact-display',
  templateUrl: './contact-display.component.html',
  styleUrls: ['./contact-display.component.scss']
})
export class ContactDisplayComponent implements OnInit {
  @Input() company: CompanyData | null = null;
  @Input() currentUser: UserData | null = null;
  @Input() showFullContact: boolean = false;
  @Input() showPIB: boolean = false;
  @Input() showEmail: boolean = true;
  @Input() showPhoneBlurred: boolean = false; // For physical-person to blur phone
  @Input() blurAll: boolean = false; // For guest to blur everything
  @Input() profileFeatures: ProfileFeatures | null = null;

  ngOnInit(): void {
    console.log('ContactDisplay - showEmail:', this.showEmail);
    console.log('ContactDisplay - showFullContact:', this.showFullContact);
    console.log('ContactDisplay - showPIB:', this.showPIB);
    console.log('ContactDisplay - showPhoneBlurred:', this.showPhoneBlurred);
    console.log('ContactDisplay - blurAll:', this.blurAll);
  }

  getAcfValue(fieldName: string, fallback: string = ''): string {
    return this.company?.acf?.[fieldName] || fallback;
  }

  getBlurredEmail(email: string): string {
    if (!email) return '••••••••••@••••••.com';
    
    const parts = email.split('@');
    if (parts.length !== 2) return '••••••••••@••••••.com';
    
    const localPart = parts[0];
    const domainParts = parts[1].split('.');
    
    const visibleLocal = localPart.length > 2 ? localPart.substring(0, 2) + '••••••' : '••••••';
    
    let visibleDomain = '';
    if (domainParts.length > 1) {
      const mainDomain = domainParts[0];
      const extension = domainParts[domainParts.length - 1];
      visibleDomain = (mainDomain.length > 0 ? mainDomain.charAt(0) + '••••' : '••••') + '.' + extension;
    } else {
      visibleDomain = '••••.com';
    }
    
    return visibleLocal + '@' + visibleDomain;
  }

  getBlurredPhone(phone: string): string {
    if (!phone) return '••• •••• ••••';
    
    if (phone.length <= 4) {
      return '••• •••• ••••';
    }
    
    // Show first 3 and last 2 digits
    const visible = phone.substring(0, 3) + ' •••• ' + phone.substring(phone.length - 2);
    return visible;
  }

  getBlurredCity(city: string): string {
    if (!city) return '••••••••';
    
    if (city.length <= 3) {
      return '•'.repeat(city.length);
    }
    
    // Show first letter and blur the rest
    return city.charAt(0) + '•'.repeat(city.length - 1);
  }

  getBlurredPIB(pib: string): string {
    if (!pib) return '••••••••••';
    
    if (pib.length <= 4) {
      return '••••••••••';
    }
    
    const visible = pib.substring(0, 2) + '••••••' + pib.substring(pib.length - 2);
    return visible;
  }
}