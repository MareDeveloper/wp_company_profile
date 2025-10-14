import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProfileService } from 'src/app/profile.service';
import { WpServicesService } from 'src/app/wp-services.service';

@Component({
  selector: 'app-listing-details',
  templateUrl: './listing-details.component.html',
  styleUrls: ['./listing-details.component.scss']
})
export class ListingDetailsComponent implements OnInit {
  companyId: string = '';
  company: any = null;
  loading: boolean = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private wpService: WpServicesService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    // Get the company ID from route parameters
    this.companyId = this.route.snapshot.paramMap.get('id') || '';
    
    if (this.companyId) {
      this.loadCompanyDetails();
    } else {
      this.toastr.error('Company ID not provided');
      this.router.navigate(['/listing']);
    }
  }

  loadCompanyDetails(): void {
    this.loading = true;
    
    // For now, we'll get all companies and find the specific one
    // Later we can create a dedicated endpoint for single company
    this.wpService.getAllCompanies().subscribe({
      next: (companies: any[]) => {
        this.company = companies.find(c => c.id.toString() === this.companyId);
        
        if (!this.company) {
          this.toastr.error('Company not found');
          this.router.navigate(['/listing']);
          return;
        }
        
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading company details:', error);
        this.toastr.error('Failed to load company details');
        this.loading = false;
      }
    });
  }
}
