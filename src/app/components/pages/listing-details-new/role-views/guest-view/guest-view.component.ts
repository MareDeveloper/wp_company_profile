import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { CompanyData } from '../../container/listing-details-container.component';

@Component({
  selector: 'app-guest-view',
  templateUrl: './guest-view.component.html',
  styleUrls: ['./guest-view.component.scss']
})
export class GuestViewComponent {
  @Input() company: CompanyData | null = null;

  constructor(private router: Router) {}

  onLoginClick(): void {
    this.router.navigate(['/login-register']);
  }

  onRegisterClick(): void {
    this.router.navigate(['/login-register']);
  }
}