import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { CompanyData, UserData } from '../../container/listing-details-container.component';

@Component({
  selector: 'app-physical-person-view',
  templateUrl: './physical-person-view.component.html',
  styleUrls: ['./physical-person-view.component.scss']
})
export class PhysicalPersonViewComponent {
  @Input() company: CompanyData | null = null;
  @Input() currentUser: UserData | null = null;

  constructor(private router: Router) {}

  onCreateCompanyClick(): void {
    this.router.navigate(['/create-profile']);
  }
}