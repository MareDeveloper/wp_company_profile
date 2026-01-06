import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/auth.service';
import { WpServicesService } from 'src/app/wp-services.service';

@Component({
  selector: 'app-navbar-style-two',
  templateUrl: './navbar-style-two.component.html',
  styleUrls: ['./navbar-style-two.component.scss']
})
export class NavbarStyleTwoComponent implements OnInit {

  isTokenExpired: boolean;
  isLoggedIn$ 
  userProfiles: any[] = []
  hasProfile: boolean = false
  loading: boolean = true

  constructor(
    private toaster: ToastrService, 
    private router: Router,
    private authService: AuthService,
    private wpService: WpServicesService
  ) { }

  ngOnInit(): void {
    this.isLoggedIn$ = this.authService.isLoggedIn()
    this.checkUserProfiles();
  }

  checkUserProfiles(): void {
    const token = this.authService.getToken();
    if (token) {
      this.loading = true;
      this.wpService.getUserProfiles(token).subscribe({
        next: (profiles) => {
          this.userProfiles = profiles.filter(profile => profile.status === 'publish');
          this.hasProfile = this.userProfiles.length > 0;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error fetching user profiles:', error);
          this.hasProfile = false;
          this.loading = false;
        }
      });
    } else {
      this.hasProfile = false;
      this.loading = false;
    }
  }

  onCreateProfileClick(): void {
    const token = localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token');
    if (token) {
      this.router.navigate(['/create-profile']);
    } else {
      this.toaster.error('Morate biti ulogovani da biste kreirali profil.', 'Upozorenje');
      this.router.navigate(['/login-register']);
    }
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

}
