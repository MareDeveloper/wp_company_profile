import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar-style-two',
  templateUrl: './navbar-style-two.component.html',
  styleUrls: ['./navbar-style-two.component.scss']
})
export class NavbarStyleTwoComponent implements OnInit {

  constructor(private toaster: ToastrService, private router: Router) { }
    isTokenExpired: boolean;

  ngOnInit(): void {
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

}
