import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from 'src/app/auth.service';
import { WpServicesService } from 'src/app/wp-services.service';
import { ProfileFeaturesService, ProfileFeatures, ProfileType } from '../services/profile-features.service';

export interface CompanyData {
  id: string;
  post_type?: string; // 'basic_profile', 'standard_profile', or 'premium_profile'
  title: { rendered: string };
  acf: {
    company_name?: string;
    company_address?: string;
    company_city?: string;
    company_phone?: string;
    company_email?: string;
    company_about?: string;
    company_offers?: string;
    company_buying?: string;
    company_logo?: { url: string };
    cover_image?: { url: string };
    status?: string;
    [key: string]: any;
  };
  author_id: number;
  date: string;
}

export interface UserData {
  id: number | null;
  roles: string[];
  isLoggedIn: boolean;
  hasPublishedProfile?: boolean;
}

export type UserType = 'guest' | 'physical-person' | 'profile-creator-no-profile' | 'profile-creator-with-profile' | 'company-owner';

@Component({
  selector: 'app-listing-details-container',
  templateUrl: './listing-details-container.component.html',
  styleUrls: ['./listing-details-container.component.scss']
})
export class ListingDetailsContainerComponent implements OnInit, OnDestroy {
  // Data
  companyId: string = '';
  company: CompanyData | null = null;
  currentUser: UserData = {
    id: null,
    roles: [],
    isLoggedIn: false
  };
  
  // State
  loading: boolean = true;
  userType: UserType = 'guest';
  checkingUserProfile: boolean = false;
  
  // Profile Features
  profileFeatures: ProfileFeatures | null = null;
  profileType: ProfileType | null = null;

  // Contact Form
  contactForm = {
    sender_name: '',
    sender_email: '',
    sender_phone: '',
    contact_date: '',
    message: ''
  };
  
  contactFormErrors: any = {};
  contactFormSubmitting: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private wpService: WpServicesService,
    private toastr: ToastrService,
    private profileFeaturesService: ProfileFeaturesService
  ) {}

  ngOnInit(): void {
    this.companyId = this.route.snapshot.paramMap.get('id') || '';
    
    if (!this.companyId) {
      this.toastr.error('Company ID not provided');
      this.router.navigate(['/listing']);
      return;
    }

    // Load data in parallel
    this.loadCompanyData();
    this.loadUserData();
  }

  private loadCompanyData(): void {
    console.log('Container: Loading company data for ID:', this.companyId);
    this.wpService.getCompanyById(this.companyId).subscribe({
      next: (company: CompanyData) => {
        console.log('Container: Company data received:', company.id);
        console.log('Container: Company ACF:', company.acf);
        console.log('Container: Gallery photos:', company.acf?.gallery_photos);
        
        this.company = company;
        this.loadProfileFeatures(); // Load profile features
        this.updateUserType(); // Update user type after company loads
        this.loading = false;
        
        console.log('Container: Company assigned, Angular should detect change');
      },
      error: (error) => {
        console.error('Error loading company:', error);
        this.toastr.error('Company not found');
        this.router.navigate(['/listing']);
        this.loading = false;
      }
    });
  }
  
  private loadProfileFeatures(): void {
    if (!this.company) return;
    
    // Get profile type from post_type (basic_profile, standard_profile, premium_profile)
    const profileType = this.company.post_type || 'basic_profile';
    
    this.profileType = profileType as ProfileType;
    this.profileFeatures = this.profileFeaturesService.getProfileFeatures(this.profileType);
    
    console.log('Profile Type:', this.profileType);
    console.log('Profile Features:', this.profileFeatures);
  }

  private loadUserData(): void {
    if (!this.authService.isLoggedIn()) {
      this.currentUser = {
        id: null,
        roles: [],
        isLoggedIn: false
      };
      this.updateUserType();
      return;
    }

    const token = this.authService.getToken();
    if (!token) {
      this.currentUser = {
        id: null,
        roles: [],
        isLoggedIn: false
      };
      this.updateUserType();
      return;
    }

    this.authService.getUserRole().subscribe({
      next: (userData) => {
        this.currentUser = {
          id: userData.id,
          roles: userData.roles || [],
          isLoggedIn: true
        };

        // Check for published profile if profile_creator
        if (this.currentUser.roles.includes('profile_creator')) {
          this.checkUserProfile(token);
        } else {
          this.updateUserType();
        }
      },
      error: (error) => {
        console.error('Error loading user data:', error);
        this.currentUser = {
          id: null,
          roles: [],
          isLoggedIn: false
        };
        this.updateUserType();
      }
    });
  }

  private checkUserProfile(token: string): void {
    this.checkingUserProfile = true;
    
    this.wpService.getUserProfiles(token).subscribe({
      next: (profiles) => {
        const publishedProfiles = profiles.filter(profile => profile.status === 'publish');
        this.currentUser.hasPublishedProfile = publishedProfiles.length > 0;
        this.checkingUserProfile = false;
        this.updateUserType();
      },
      error: (error) => {
        console.error('Error checking user profiles:', error);
        this.currentUser.hasPublishedProfile = false;
        this.checkingUserProfile = false;
        this.updateUserType();
      }
    });
  }

  private updateUserType(): void {
    if (!this.currentUser.isLoggedIn) {
      this.userType = 'guest';
      return;
    }

    if (this.currentUser.roles.includes('physical_person')) {
      this.userType = 'physical-person';
      return;
    }

    if (this.currentUser.roles.includes('profile_creator')) {
      if (this.currentUser.hasPublishedProfile) {
        // Check if viewing own company
        if (this.company && this.currentUser.id && 
            String(this.currentUser.id) === String(this.company.author_id)) {
          this.userType = 'company-owner';
        } else {
          this.userType = 'profile-creator-with-profile';
        }
      } else {
        this.userType = 'profile-creator-no-profile';
      }
      return;
    }

    // Fallback
    this.userType = 'guest';
  }

  sendContactMessage(): void {
    if (!this.validateContactForm()) {
      return;
    }

    const token = this.authService.getToken();
    if (!token) {
      this.toastr.error('Morate biti ulogovani da biste poslali poruku');
      return;
    }

    this.contactFormSubmitting = true;
    this.contactFormErrors = {};

    const messageData = {
      company_id: parseInt(this.companyId),
      sender_name: this.contactForm.sender_name,
      sender_email: this.contactForm.sender_email,
      sender_phone: this.contactForm.sender_phone,
      contact_date: this.contactForm.contact_date,
      message: this.contactForm.message
    };

    this.wpService.sendContactMessage(messageData, token).subscribe({
      next: (response) => {
        this.toastr.success('Poruka je uspešno poslata!', 'Uspeh');
        this.resetContactForm();
        this.contactFormSubmitting = false;
      },
      error: (error) => {
        console.error('Error sending contact message:', error);
        if (error.error && error.error.errors) {
          this.contactFormErrors = error.error.errors;
        } else {
          this.toastr.error('Greška pri slanju poruke. Pokušajte ponovo.', 'Greška');
        }
        this.contactFormSubmitting = false;
      }
    });
  }

  private validateContactForm(): boolean {
    this.contactFormErrors = {};
    let isValid = true;

    if (!this.contactForm.sender_name.trim()) {
      this.contactFormErrors.sender_name = 'Ime je obavezno';
      isValid = false;
    }

    if (!this.contactForm.sender_email.trim()) {
      this.contactFormErrors.sender_email = 'Email je obavezan';
      isValid = false;
    } else if (!this.isValidEmail(this.contactForm.sender_email)) {
      this.contactFormErrors.sender_email = 'Neispravna email adresa';
      isValid = false;
    }

    if (!this.contactForm.sender_phone.trim()) {
      this.contactFormErrors.sender_phone = 'Telefon je obavezan';
      isValid = false;
    }

    if (!this.contactForm.contact_date) {
      this.contactFormErrors.contact_date = 'Datum kontakta je obavezan';
      isValid = false;
    }

    return isValid;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private resetContactForm(): void {
    this.contactForm = {
      sender_name: '',
      sender_email: '',
      sender_phone: '',
      contact_date: '',
      message: ''
    };
  }

  sendCooperationRequest(): void {
    const token = this.authService.getToken();
    if (!token) {
      this.toastr.error('Morate biti ulogovani da biste poslali zahtev za saradnju', 'Greška');
      return;
    }

    if (!this.companyId) {
      this.toastr.error('ID kompanije nije pronađen', 'Greška');
      return;
    }

    // Confirm before sending
    if (!confirm('Da li ste sigurni da želite da pošaljete zahtev za saradnju ovoj kompaniji?')) {
      return;
    }

    this.toastr.info('Slanje zahteva za saradnju...', 'Molimo sačekajte');

    this.wpService.sendCooperationRequest(parseInt(this.companyId), token).subscribe({
      next: (response) => {
        this.toastr.success('Zahtev za saradnju je uspešno poslat!', 'Uspeh');
        console.log('Cooperation request sent successfully:', response);
      },
      error: (error) => {
        console.error('Error sending cooperation request:', error);
        let errorMessage = 'Greška pri slanju zahteva za saradnju. Pokušajte ponovo.';
        
        if (error.error && error.error.message) {
          errorMessage = error.error.message;
        }
        
        this.toastr.error(errorMessage, 'Greška');
      }
    });
  }

  openDirectContact(): void {
    if (this.company?.acf?.company_email) {
      window.location.href = `mailto:${this.company.acf.company_email}`;
    } else {
      this.toastr.error('Email adresa kompanije nije dostupna', 'Greška');
    }
  }

  onGalleryUpdated(): void {
    // Reload company data to get updated gallery
    console.log('Container: Gallery updated event received, reloading company data');
    this.loadCompanyData();
  }
  
  // Profile Features Helper Methods
  hasFeature(featureName: keyof ProfileFeatures): boolean {
    if (!this.profileFeatures) return false;
    const value = this.profileFeatures[featureName];
    
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value > 0;
    
    return false;
  }
  
  getFeatureValue(featureName: keyof ProfileFeatures): any {
    return this.profileFeatures ? this.profileFeatures[featureName] : null;
  }
  
  getProfileBadgeColor(): string {
    return this.profileFeaturesService.getProfileBadgeColor(this.profileType);
  }
  
  getProfileIcon(): string {
    return this.profileFeaturesService.getProfileIcon(this.profileType);
  }
  
  getUpgradeSuggestions(): string[] {
    return this.profileFeaturesService.getUpgradeSuggestions(this.profileType);
  }
  
  needsUpgradeForFeature(featureName: keyof ProfileFeatures): { needsUpgrade: boolean, requiredProfile?: ProfileType } {
    return this.profileFeaturesService.needsUpgradeForFeature(this.profileType, featureName);
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }
}