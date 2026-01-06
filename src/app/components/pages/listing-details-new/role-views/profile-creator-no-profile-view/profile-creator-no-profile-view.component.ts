import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { CompanyData, UserData } from '../../container/listing-details-container.component';

@Component({
  selector: 'app-profile-creator-no-profile-view',
  templateUrl: './profile-creator-no-profile-view.component.html',
  styleUrls: ['./profile-creator-no-profile-view.component.scss']
})
export class ProfileCreatorNoProfileViewComponent {
  @Input() company: CompanyData | null = null;
  @Input() currentUser: UserData | null = null;

  constructor(private router: Router) {}

  onCreateProfileClick(): void {
    this.router.navigate(['/create-profile']);
  }
}