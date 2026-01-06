import { Component, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from 'src/app/auth.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import { WpServicesService } from 'src/app/wp-services.service';
import { Subscription } from 'rxjs';
import { timeout, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-navbar-style-one',
  templateUrl: './navbar-style-one.component.html',
  styleUrls: ['./navbar-style-one.component.scss']
})
export class NavbarStyleOneComponent implements OnInit, OnDestroy {

  isLoggedIn$
  isPhysicalPerson: boolean = false
  userProfiles: any[] = []
  hasProfile: boolean = false
  loading: boolean = false
  private profileCheckInProgress: boolean = false
  private subscription: Subscription = new Subscription()

  constructor(
    private authService: AuthService, 
    private toaster: ToastrService, 
    private router: Router,
    private wpService: WpServicesService
  ) { }

  ngOnInit(): void {
    try {
      // Initialize authentication state
      this.isLoggedIn$ = this.authService.isLoggedIn();
      
      // Subscribe to login state changes and check profiles accordingly
      this.subscription.add(
        this.isLoggedIn$.subscribe(isLoggedIn => {
          if (isLoggedIn) {
            this.authService.extractUserRole();
            this.isPhysicalPerson = !this.authService.canCreateProfile();
            this.checkUserProfiles();
          } else {
            // Reset state for logged out users
            this.hasProfile = false;
            this.userProfiles = [];
            this.loading = false;
            this.isPhysicalPerson = false;
          }
        })
      );

      // Safety timeout to ensure loading doesn't get stuck
      setTimeout(() => {
        if (this.loading) {
          console.warn('Navbar loading timeout - forcing loading to false');
          this.loading = false;
          this.profileCheckInProgress = false;
        }
      }, 15000); // 15 seconds maximum loading time
      
    } catch (error) {
      console.error('Error initializing navbar:', error);
      this.loading = false;
      this.hasProfile = false;
    }
  }

  checkUserProfiles(): void {
    // Prevent multiple simultaneous requests
    if (this.profileCheckInProgress) {
      return;
    }

    const token = this.authService.getToken();
    if (!token) {
      this.hasProfile = false;
      this.loading = false;
      return;
    }

    this.profileCheckInProgress = true;
    this.loading = true;
    
    this.subscription.add(
      this.wpService.getUserProfiles(token).pipe(
        timeout(10000), // 10 second timeout
        catchError((error) => {
          console.error('Error fetching user profiles:', error);
          this.hasProfile = false;
          this.userProfiles = [];
          this.loading = false;
          this.profileCheckInProgress = false;
          
          // Don't show error toast for network issues, just log them
          if (error.status !== 0 && error.status !== 401) {
            console.warn('Profile fetch failed:', error.message);
          }
          
          // Return empty array to prevent further errors
          return of([]);
        })
      ).subscribe({
        next: (profiles) => {
          try {
            this.userProfiles = Array.isArray(profiles) ? 
              profiles.filter(profile => profile.status === 'publish') : [];
            this.hasProfile = this.userProfiles.length > 0;
          } catch (error) {
            console.error('Error processing profiles:', error);
            this.userProfiles = [];
            this.hasProfile = false;
          }
          this.loading = false;
          this.profileCheckInProgress = false;
        },
        error: (error) => {
          // This should rarely execute due to catchError above
          console.error('Unexpected error in profile subscription:', error);
          this.hasProfile = false;
          this.userProfiles = [];
          this.loading = false;
          this.profileCheckInProgress = false;
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  onCreateProfileClick(): void {
    const token = localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token');

    if (!token) {
      this.toaster.error('Morate biti ulogovani da biste kreirali profil.', 'Upozorenje');
      this.router.navigate(['/login-register']);
      return;
    }

    this.router.navigate(['/create-profile']);
  }

  onViewProfileClick(): void {
    if (this.userProfiles.length > 0) {
      // Navigate to the first published profile
      const profileId = this.userProfiles[0].id;
      this.router.navigate(['/listing-details-new', profileId]);
    } else {
      this.toaster.info('Nemate objavljen profil.', 'Info');
    }
  }

  logout(): void {
    this.authService.logout();
    // Reset profile state after logout
    this.hasProfile = false;
    this.userProfiles = [];
    this.loading = false;
    this.isPhysicalPerson = false;
    this.profileCheckInProgress = false;
  }


}
