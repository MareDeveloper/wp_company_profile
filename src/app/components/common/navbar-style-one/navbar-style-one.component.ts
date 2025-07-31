import { Component, OnInit } from '@angular/core';
import { AuthService } from 'src/app/auth.service';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar-style-one',
  templateUrl: './navbar-style-one.component.html',
  styleUrls: ['./navbar-style-one.component.scss']
})
export class NavbarStyleOneComponent implements OnInit {

  isLoggedIn$

  constructor(private authService: AuthService, private toaster: ToastrService, private router: Router) { }

  ngOnInit(): void {
    this.isLoggedIn$ = this.authService.isLoggedIn()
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

  logout(): void {
    this.authService.logout()
  }


}
