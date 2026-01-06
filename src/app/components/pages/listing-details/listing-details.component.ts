import { Component, OnInit, OnDestroy } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProfileService } from 'src/app/profile.service';
import { WpServicesService } from 'src/app/wp-services.service';
import { AuthService } from 'src/app/auth.service';

@Component({
  selector: 'app-listing-details',
  templateUrl: './listing-details.component.html',
  styleUrls: ['./listing-details.component.scss']
})
export class ListingDetailsComponent implements OnInit, OnDestroy {
  companyId: string = '';
  company: any = null;
  loading: boolean = true;
  cooperationRequestSent: boolean = false;
  sendingRequest: boolean = false;
  currentUser: any = null;
  
  // User profile status
  userHasPublishedProfile: boolean = false;
  checkingUserProfile: boolean = false;
  
  // Simple boolean properties - set once, never calculated in template
  isUserLoggedIn: boolean = false;
  isUserPhysicalPerson: boolean = false;
  isUserProfileCreator: boolean = false;
  canUserSendCooperationRequest: boolean = false;
  isUserViewingOwnProfile: boolean = false;

  // Contact form properties
  contactForm = {
    sender_name: '',
    sender_email: '',
    sender_phone: '',
    contact_date: '',
    message: ''
  };
  
  contactFormErrors: any = {};
  sendingContactMessage: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private wpService: WpServicesService,
    private toastr: ToastrService,
    private authService: AuthService
  ) {
    // Initialize all boolean properties to prevent undefined errors
    this.isUserLoggedIn = false;
    this.isUserPhysicalPerson = false;
    this.isUserProfileCreator = false;
    this.canUserSendCooperationRequest = false;
    this.isUserViewingOwnProfile = false;
  }

  ngOnInit(): void {
    console.log('ListingDetailsComponent ngOnInit called');
    
    // Get the company ID from route parameters
    this.companyId = this.route.snapshot.paramMap.get('id') || '';
    console.log('Company ID from route:', this.companyId);
    
    if (this.companyId) {
      this.loadCompanyDetails();
      this.loadCurrentUser();
      
      // Safety timeout to prevent infinite checkingUserProfile state
      setTimeout(() => {
        if (this.checkingUserProfile) {
          console.warn('Force stopping checkingUserProfile after timeout');
          this.checkingUserProfile = false;
        }
      }, 10000); // 10 seconds timeout
    } else {
      this.toastr.error('Company ID not provided');
      this.router.navigate(['/listing']);
    }
  }

  loadCompanyDetails(): void {
    console.log('Loading company details for ID:', this.companyId);
    this.loading = true;
    
    // Use the dedicated single company endpoint for better performance
    this.wpService.getCompanyById(this.companyId).subscribe({
      next: (company: any) => {
        console.log('Company data received:', company);
        this.company = company;
        this.loading = false;
        
        // Recalculate user properties since company data changed (affects isViewingOwnProfile)
        this.calculateUserProperties();
        
        console.log('Company loaded successfully, loading set to false');
      },
      error: (error) => {
        console.error('Error loading company details:', error);
        
        if (error.status === 404) {
          this.toastr.error('Company not found');
        } else {
          this.toastr.error('Failed to load company details');
        }
        
        this.router.navigate(['/listing']);
        this.loading = false;
      }
    });
  }

  // Helper method to get display value from ACF fields
  getAcfValue(fieldName: string, fallback: string = ''): string {
    return this.company?.acf?.[fieldName] || fallback;
  }

  // Helper method to get formatted address
  getFormattedAddress(): string {
    const address = this.getAcfValue('company_address');
    const city = this.getAcfValue('company_city');
    const country = this.getAcfValue('countrySelected');
    
    return [address, city, country].filter(Boolean).join(', ');
  }

  // Load current user information and check their profile status
  loadCurrentUser(): void {
    // Initialize to false by default
    this.checkingUserProfile = false;
    
    // Immediately stop checking for non-logged in users
    if (!this.authService.isLoggedIn()) {
      this.checkingUserProfile = false;
      this.currentUser = {
        id: null,
        roles: [],
        isLoggedIn: false
      };
      this.calculateUserProperties();
      console.log('User not logged in');
      return;
    }

    const token = this.authService.getToken();
    if (!token) {
      this.checkingUserProfile = false;
      this.currentUser = {
        id: null,
        roles: [],
        isLoggedIn: false
      };
      this.calculateUserProperties();
      console.log('No token found');
      return;
    }

    // Get user info from AuthService first, then decide if we need profile checking
    this.authService.getUserRole().subscribe({
      next: (userData) => {
        const roles = userData.roles || [];
        this.currentUser = {
          id: userData.id,
          roles: roles,
          isLoggedIn: true
        };
        
        console.log('User data loaded:', {
          id: userData.id,
          roles: roles,
          isLoggedIn: true
        });
        
        // Calculate user properties immediately after setting currentUser
        this.calculateUserProperties();
        
        // Only start checking for profile_creator role
        // Physical persons and other roles don't need profile checking
        if (roles.includes('profile_creator')) {
          // Only NOW start the checking process for profile creators
          this.checkingUserProfile = true;
          this.checkUserPublishedProfiles(token);
        } else {
          // For physical_person and other roles, never start checking
          this.checkingUserProfile = false;
          this.userHasPublishedProfile = false;
          console.log('User role does not require profile checking:', roles);
        }
      },
      error: (error) => {
        console.error('Error getting user role:', error);
        this.currentUser = {
          id: null,
          roles: [],
          isLoggedIn: false
        };
        
        // Calculate user properties when user data changes
        this.calculateUserProperties();
        
        this.checkingUserProfile = false;
        this.userHasPublishedProfile = false;
      }
    });
  }

  // Check if current user has published company profiles
  checkUserPublishedProfiles(token: string): void {
    this.checkingUserProfile = true;
    this.wpService.getUserProfiles(token).subscribe({
      next: (profiles) => {
        // Check if user has any published profiles
        const publishedProfiles = profiles.filter(profile => profile.status === 'publish');
        this.userHasPublishedProfile = publishedProfiles.length > 0;
        this.checkingUserProfile = false;
        
        // Recalculate user properties since userHasPublishedProfile changed
        this.calculateUserProperties();
        
        console.log('User has published profiles:', this.userHasPublishedProfile);
      },
      error: (error) => {
        console.error('Error checking user profiles:', error);
        this.userHasPublishedProfile = false;
        this.checkingUserProfile = false;
        
        // Recalculate user properties since userHasPublishedProfile changed
        this.calculateUserProperties();
      }
    });
  }

  // Check if current user can send cooperation requests
  canSendCooperationRequest(): boolean {
    return !!this.canUserSendCooperationRequest;
  }

  // Simple getter methods that return pre-calculated boolean values
  isLoggedIn(): boolean {
    return !!this.isUserLoggedIn;
  }

  isPhysicalPerson(): boolean {
    return !!this.isUserPhysicalPerson;
  }

  isProfileCreator(): boolean {
    return !!this.isUserProfileCreator;
  }

  // Calculate all user properties once when user data changes
  private calculateUserProperties(): void {
    try {
      console.log('Calculating user properties...');
      
      // Default values
      this.isUserLoggedIn = false;
      this.isUserPhysicalPerson = false;
      this.isUserProfileCreator = false;
      this.canUserSendCooperationRequest = false;
      this.isUserViewingOwnProfile = false;

      if (!this.currentUser || !this.currentUser.isLoggedIn) {
        console.log('User not logged in - all properties set to false');
        return;
      }

      // Set basic properties
      this.isUserLoggedIn = true;
      const userRoles = this.currentUser.roles || [];
      this.isUserPhysicalPerson = userRoles.includes('physical_person');
      this.isUserProfileCreator = userRoles.includes('profile_creator');

      // Calculate if user can send cooperation requests
      this.canUserSendCooperationRequest = this.calculateCanSendCooperationRequest();
      
      // Calculate if viewing own profile
      this.isUserViewingOwnProfile = this.calculateIsViewingOwnProfile();

      console.log('User properties calculated:', {
        isLoggedIn: this.isUserLoggedIn,
        isPhysicalPerson: this.isUserPhysicalPerson,
        isProfileCreator: this.isUserProfileCreator,
        canSendCooperationRequest: this.canUserSendCooperationRequest,
        isViewingOwnProfile: this.isUserViewingOwnProfile,
        roles: userRoles
      });
    } catch (error) {
      console.error('Error calculating user properties:', error);
      // Set safe defaults
      this.isUserLoggedIn = false;
      this.isUserPhysicalPerson = false;
      this.isUserProfileCreator = false;
      this.canUserSendCooperationRequest = false;
      this.isUserViewingOwnProfile = false;
    }
  }

  private calculateCanSendCooperationRequest(): boolean {
    // Use direct checks instead of relying on not-yet-set properties
    if (!this.currentUser || !this.currentUser.isLoggedIn) {
      return false;
    }
    
    const userRoles = this.currentUser.roles || [];
    
    // Check if user is a physical person
    if (userRoles.includes('physical_person')) {
      return false;
    }
    
    if (userRoles.includes('profile_creator') && !this.userHasPublishedProfile) {
      return false;
    }
    
    if (this.company && this.currentUser.id) {
      const currentUserId = String(this.currentUser.id);
      const companyAuthorId = String(this.company.author_id);
      if (currentUserId === companyAuthorId) {
        return false;
      }
    }
    
    return true;
  }

  private calculateIsViewingOwnProfile(): boolean {
    // Use direct checks instead of relying on not-yet-set properties
    if (!this.currentUser || !this.currentUser.isLoggedIn || !this.company || !this.currentUser.id) {
      return false;
    }
    
    const currentUserId = String(this.currentUser.id);
    const companyAuthorId = String(this.company.author_id);
    return currentUserId === companyAuthorId;
  }



  // Check if user has no profile at all
  hasNoProfile(): boolean {
    if (!this.isLoggedIn()) return true;
    if (this.isPhysicalPerson()) return false;
    // You can add logic here to check if user has any company profiles
    // For now, we'll assume logged-in non-physical users might not have profiles
    return false;
  }

  // Get user action message based on their status
  getUserStatusMessage(): string {
    if (!this.isLoggedIn()) {
      return 'Please register or login to request cooperation';
    }
    if (this.isPhysicalPerson()) {
      return 'Physical persons can view contact information but cannot send cooperation requests';
    }
    if (this.isProfileCreatorWithoutProfile()) {
      return 'Create and publish your company profile to access full business features';
    }
    if (this.hasNoProfile()) {
      return 'Create your company profile to send cooperation requests';
    }
    return '';
  }

  // Helper method to distinguish actual physical persons from profile creators without profiles
  isActualPhysicalPerson(): boolean {
    if (!this.currentUser) return false;
    const userRoles = this.currentUser.roles || [];
    return userRoles.includes('physical_person');
  }

  // Helper method to check if user is profile creator without published profile
  isProfileCreatorWithoutProfile(): boolean {
    if (!this.currentUser) return false;
    const userRoles = this.currentUser.roles || [];
    return userRoles.includes('profile_creator') && !this.userHasPublishedProfile;
  }

  // Enhanced method to provide detailed user status for debugging/UI
  getUserAccessLevel(): string {
    if (!this.isLoggedIn()) {
      return 'anonymous';
    }
    if (this.isPhysicalPerson()) {
      return 'physical_person';
    }
    if (this.isProfileCreatorWithoutProfile()) {
      return 'profile_creator_no_profile';
    }
    if (this.canSendCooperationRequest()) {
      return 'company_owner';
    }
    return 'registered_user';
  }

  // Get preview text for anonymous users (first 100 characters)
  getPreviewText(text: string): string {
    if (!text) return 'Information available after registration...';
    if (text.length <= 100) return text;
    return text.substring(0, 100) + '...';
  }

  // Get company status based on various factors
  getCompanyStatus(): string {
    if (!this.company) return 'Učitava...';
    
    // Check if company is new (registered within the last 6 months)
    if (this.isNewCompany()) {
      return ' Novo ';
    }
    
    // Check if company is actively seeking cooperation
    if (this.isActivelySeekingCooperation()) {
      return ' Aktivno traži saradnju ';
    }
    
    // Check if company is verified/established
    if (this.isVerifiedCompany()) {
      return ' Verifikovan partner ';
    }
    
    // Default status for active companies
    return ' Aktivan ';
  }

  // Get status subtext for additional context
  getCompanyStatusSubtext(): string {
    if (!this.company) return '';
    
    if (this.isNewCompany()) {
      return ' Registrovana nedavno ';
    }
    
    if (this.isActivelySeekingCooperation()) {
       return ' Traži partnere ';
    }
    
    if (this.isVerifiedCompany()) {
      return ' Dugogodišnji član ';
    }

    return ' Dostupan za kontakt ';
  }

  // Get CSS class for status styling
  getCompanyStatusClass(): string {
    if (!this.company) return 'status-loading';
    
    if (this.isNewCompany()) {
      return 'status-new';
    }
    
    if (this.isActivelySeekingCooperation()) {
      return 'status-seeking';
    }
    
    if (this.isVerifiedCompany()) {
      return 'status-verified';
    }
    
    return 'status-active';
  }

  // Helper method to check if company is new
  private isNewCompany(): boolean {
    if (!this.company?.date) return false;
    
    const registrationDate = new Date(this.company.date);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    return registrationDate > sixMonthsAgo;
  }

  // Helper method to check if company is actively seeking cooperation
  private isActivelySeekingCooperation(): boolean {
    // Check if company has specified what they're buying (looking for partners)
    const companyBuying = this.getAcfValue('company_buying');
    return !!companyBuying && companyBuying.trim().length > 10;
  }

  // Helper method to check if company is verified/established
  private isVerifiedCompany(): boolean {
    if (!this.company?.date) return false;
    
    const registrationDate = new Date(this.company.date);
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    
    // Consider company verified if registered over 2 years ago and has complete profile
    const hasCompleteProfile = !!this.getAcfValue('company_about') && 
                              !!this.getAcfValue('company_offers') && 
                              !!this.getAcfValue('company_phone');
    
    return registrationDate < twoYearsAgo && hasCompleteProfile;
  }

  // Contact form validation methods
  validateContactForm(): boolean {
    this.contactFormErrors = {};
    let isValid = true;

    // Validate name (minimum 3 characters)
    if (!this.contactForm.sender_name || this.contactForm.sender_name.trim().length < 3) {
      this.contactFormErrors.sender_name = 'Ime mora imati najmanje 3 karaktera';
      isValid = false;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!this.contactForm.sender_email || !emailRegex.test(this.contactForm.sender_email)) {
      this.contactFormErrors.sender_email = 'Molimo unesite validnu email adresu';
      isValid = false;
    }

    // Validate phone (numbers, spaces, +, -, (), allowed)
    const phoneRegex = /^[0-9+\-\s\(\)]+$/;
    if (!this.contactForm.sender_phone || !phoneRegex.test(this.contactForm.sender_phone)) {
      this.contactFormErrors.sender_phone = 'Molimo unesite validan broj telefona';
      isValid = false;
    }

    // Validate contact date (must be in future)
    if (!this.contactForm.contact_date) {
      this.contactFormErrors.contact_date = 'Molimo izaberite datum kontakta';
      isValid = false;
    } else {
      const contactDate = new Date(this.contactForm.contact_date);
      const now = new Date();
      if (contactDate <= now) {
        this.contactFormErrors.contact_date = 'Datum kontakta mora biti u budućnosti';
        isValid = false;
      }
    }

    // Validate message (not empty, max 500 characters)
    if (!this.contactForm.message || this.contactForm.message.trim().length === 0) {
      this.contactFormErrors.message = 'Poruka ne može biti prazna';
      isValid = false;
    } else if (this.contactForm.message.length > 500) {
      this.contactFormErrors.message = 'Poruka ne može biti duža od 500 karaktera';
      isValid = false;
    }

    return isValid;
  }

  // Check if contact form is valid and user can send message
  canSendContactMessage(): boolean {
    if (!this.isLoggedIn()) return false;
    if (this.sendingContactMessage) return false;
    
    // All fields must be filled
    return !!(this.contactForm.sender_name && 
             this.contactForm.sender_email && 
             this.contactForm.sender_phone && 
             this.contactForm.contact_date && 
             this.contactForm.message);
  }

  // Send contact message
  sendContactMessage(): void {
    if (!this.validateContactForm()) {
      this.toastr.error('Molimo ispravite greške u formi');
      return;
    }

    if (!this.isLoggedIn()) {
      this.toastr.error('Morate biti ulogovani da biste poslali poruku');
      return;
    }

    const token = this.authService.getToken();
    if (!token) {
      this.toastr.error('Molimo ulogujte se ponovo');
      return;
    }

    this.sendingContactMessage = true;

    const messageData = {
      company_id: parseInt(this.companyId),
      sender_name: this.contactForm.sender_name.trim(),
      sender_email: this.contactForm.sender_email.trim(),
      sender_phone: this.contactForm.sender_phone.trim(),
      contact_date: this.contactForm.contact_date,
      message: this.contactForm.message.trim()
    };

    this.wpService.sendContactMessage(messageData, token).subscribe({
      next: (response) => {
        this.sendingContactMessage = false;
        this.toastr.success('Poruka je uspešno poslata!');
        
        // Reset form
        this.contactForm = {
          sender_name: '',
          sender_email: '',
          sender_phone: '',
          contact_date: '',
          message: ''
        };
        this.contactFormErrors = {};
        
        console.log('Contact message sent:', response);
      },
      error: (error) => {
        this.sendingContactMessage = false;
        console.error('Error sending contact message:', error);
        
        if (error.error?.message) {
          this.toastr.error(error.error.message);
        } else if (error.status === 401) {
          this.toastr.error('Morate biti ulogovani da biste poslali poruku');
        } else if (error.status === 400) {
          this.toastr.error('Podaci u formi nisu validni');
        } else {
          this.toastr.error('Greška pri slanju poruke. Pokušajte ponovo.');
        }
      }
    });
  }

  // Get minimum datetime for datetime-local input (current time)
  getMinDateTime(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  // Get remaining characters for message
  getRemainingCharacters(): number {
    return 500 - (this.contactForm.message?.length || 0);
  }

  // Send cooperation request
  sendCooperationRequest(): void {
    if (!this.canSendCooperationRequest()) {
      this.toastr.error('You cannot send cooperation requests');
      return;
    }

    if (this.cooperationRequestSent) {
      this.toastr.info('Cooperation request already sent to this company');
      return;
    }

    this.sendingRequest = true;
    const token = this.authService.getToken();
    
    if (!token) {
      this.toastr.error('Please log in to send cooperation requests');
      this.sendingRequest = false;
      return;
    }

    this.wpService.sendCooperationRequest(parseInt(this.companyId), token).subscribe({
      next: (response) => {
        this.cooperationRequestSent = true;
        this.sendingRequest = false;
        this.toastr.success('Cooperation request sent successfully!');
        console.log('Cooperation request response:', response);
      },
      error: (error) => {
        this.sendingRequest = false;
        console.error('Error sending cooperation request:', error);
        
        if (error.status === 403) {
          this.toastr.error('You are not allowed to send cooperation requests');
        } else if (error.status === 404) {
          this.toastr.error('Company not found');
        } else {
          this.toastr.error('Failed to send cooperation request');
        }
      }
    });
  }

  // Utility method to blur email addresses
  getBlurredEmail(email: string): string {
    if (!email) return '••••••••••@••••••.com';
    
    const parts = email.split('@');
    if (parts.length !== 2) return '••••••••••@••••••.com';
    
    const localPart = parts[0];
    const domainParts = parts[1].split('.');
    
    // Show first 2 characters of local part
    const visibleLocal = localPart.length > 2 ? localPart.substring(0, 2) + '••••••' : '••••••';
    
    // Show first character of domain and last part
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

  // Utility method to blur PIB numbers
  getBlurredPIB(pib: string): string {
    if (!pib) return '••••••••••';
    
    // Show first 2 and last 2 digits of PIB
    if (pib.length <= 4) {
      return '••••••••••';
    }
    
    const visible = pib.substring(0, 2) + '••••••' + pib.substring(pib.length - 2);
    return visible;
  }

  // Utility method to blur general text content
  getBlurredText(text: string): string {
    if (!text) return 'Informacije su ograničene za fizička lica';
    
    // Show first 20 characters, then blur the rest
    if (text.length <= 20) {
      return '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••';
    }
    
    const preview = text.substring(0, 20);
    const blurredPart = '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••';
    
    return preview + blurredPart;
  }

  // Check if current user is viewing their own company profile
  isViewingOwnProfile(): boolean {
    return !!this.isUserViewingOwnProfile;
  }

  // Check if user should see full contact information (company owners viewing others OR their own profile)
  canSeeFullContactInfo(): boolean {
    if (!this.currentUser || !this.authService.isLoggedIn()) {
      return false;
    }
    
    // Company owners viewing their own profile should see full info
    if (this.isViewingOwnProfile()) {
      return true;
    }
    
    // Company owners viewing other profiles should see full info (same as canSendCooperationRequest logic without own profile check)
    const userRoles = this.currentUser.roles || [];
    if (userRoles.includes('physical_person')) {
      return false;
    }
    
    if (userRoles.includes('profile_creator') && !this.userHasPublishedProfile) {
      return false;
    }
    
    return true;
  }

  // Redirect to create profile page
  redirectToCreateProfile(): void {
    this.router.navigate(['/create-profile']);
  }

  // Gallery access control methods
  canViewGallery(): boolean {
    // Anonymous users cannot view gallery
    if (!this.isLoggedIn()) {
      return false;
    }
    
    // All registered users can view gallery (physical persons and company owners)
    return true;
  }

  // Check if user can see full gallery or limited version
  canSeeFullGallery(): boolean {
    if (!this.isLoggedIn()) {
      return false;
    }
    
    // Physical persons can see full gallery but cannot upload
    if (this.isPhysicalPerson()) {
      return true;
    }
    
    // Company owners with standard or premium status can see full gallery
    const userRoles = this.currentUser.roles || [];
    if (userRoles.includes('profile_creator') && !this.userHasPublishedProfile) {
      return false; // Profile creators without published profiles see limited access
    }
    
    return true; // Company owners with published profiles
  }

  // Get maximum number of photos user can upload based on company status
  getMaxPhotosAllowed(): number {
    if (!this.isLoggedIn() || this.isPhysicalPerson()) {
      return 0; // No upload permissions
    }
    
    // Check company status for limits
    const companyStatus = this.company?.acf?.status || '';
    
    switch (companyStatus.toLowerCase()) {
      case 'premium':
        return 10;
      case 'standard':
        return 3;
      case 'basic':
        return 0; // Basic accounts cannot upload photos
      default:
        return 0;
    }
  }

  // Check if user can upload photos
  canUploadPhotos(): boolean {
    return this.getMaxPhotosAllowed() > 0;
  }

  // Get company status for display
  getCompanyStatusForGallery(): string {
    const status = this.company?.acf?.status || '';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  }

  // Get gallery photos (mock for now - you'll need to implement actual photo storage)
  getGalleryPhotos(): any[] {
    // For now, return existing company images
    const photos: any[] = [];
    
    // Add cover image if exists
    if (this.company?.acf?.cover_image?.url) {
      photos.push({
        id: 'cover',
        url: this.company.acf.cover_image.url,
        alt: 'Company Cover Image',
        type: 'cover'
      });
    }
    
    // Add logo if exists
    if (this.company?.acf?.company_logo?.url) {
      photos.push({
        id: 'logo',
        url: this.company.acf.company_logo.url,
        alt: 'Company Logo',
        type: 'logo'
      });
    }
    
    // Add any additional gallery photos from ACF fields (you'll need to add these to your WordPress setup)
    if (this.company?.acf?.gallery_photos && Array.isArray(this.company.acf.gallery_photos)) {
      this.company.acf.gallery_photos.forEach((photo: any, index: number) => {
        if (photo && photo.url) {
          photos.push({
            id: `gallery_${index}`,
            url: photo.url,
            alt: photo.alt || `Gallery Image ${index + 1}`,
            type: 'gallery'
          });
        }
      });
    }
    
    return photos;
  }

  // Parse working hours from backend text format
  parseWorkingHours(): { day: string, hours: string }[] {
    try {
      const workingHoursText = this.company?.acf?.company_working_hours;
      if (!workingHoursText || typeof workingHoursText !== 'string') {
        return [];
      }

      const lines = workingHoursText.split('\n').filter((line: string) => line.trim() !== '');
      const parsedHours: { day: string, hours: string }[] = [];

      lines.forEach((line: string) => {
        const trimmedLine = line.trim();
        if (trimmedLine) {
          // Split by first space to separate day from time
          const spaceIndex = trimmedLine.indexOf(' ');
          if (spaceIndex > 0) {
            const day = trimmedLine.substring(0, spaceIndex);
            const hours = trimmedLine.substring(spaceIndex + 1);
            parsedHours.push({ day, hours });
          }
        }
      });

      return parsedHours;
    } catch (error) {
      console.error('Error parsing working hours:', error);
      return [];
    }
  }

  // Get all working days as a complete list (including closed days)
  getWorkingHoursList(): { day: string, hours: string }[] {
    // Safety check: return empty array if company is not loaded yet
    if (!this.company) {
      return [];
    }

    const parsedHours = this.parseWorkingHours();
    
    // Define all days of the week in Serbian
    const allDays = [
      'Ponedeljak',
      'Utorak', 
      'Sreda',
      'Četvrtak',
      'Petak',
      'Subota',
      'Nedelja'
    ];

    const workingHoursList: { day: string, hours: string }[] = [];

    allDays.forEach(day => {
      const found = parsedHours.find(parsed => parsed.day === day);
      if (found) {
        workingHoursList.push(found);
      } else {
        // If day is not found in working hours, mark as closed
        workingHoursList.push({ day, hours: 'Zatvoreno' });
      }
    });

    return workingHoursList;
  }

  // TrackBy function for working hours list performance optimization
  trackByDay(index: number, item: { day: string, hours: string }): string {
    return item.day;
  }

  ngOnDestroy(): void {
    // Reset all user properties
    this.isUserLoggedIn = false;
    this.isUserPhysicalPerson = false;
    this.isUserProfileCreator = false;
    this.canUserSendCooperationRequest = false;
    this.isUserViewingOwnProfile = false;
    console.log('ListingDetailsComponent destroyed, user properties reset');
  }
}
