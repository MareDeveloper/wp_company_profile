import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { WpServicesService } from 'src/app/wp-services.service';

@Component({
  selector: 'app-listing',
  templateUrl: './listing.component.html',
  styleUrls: ['./listing.component.scss']
})
export class ListingComponent implements OnInit {
  filterForm: FormGroup;
  companies: any[] = [];
  filteredCompanies: any[] = [];
  loading = false;

  constructor(private fb: FormBuilder, private WpServicesService: WpServicesService) {
    this.filterForm = this.fb.group({
      type: [''],
      city: [''],
      category: [''],
      search: ['']
    });
  }

  ngOnInit(): void {
    this.fetchCompanies();
    this.filterForm.valueChanges.subscribe(() => {
      this.applyFilters();
    });
  }

  fetchCompanies() {
    this.loading = true;
    // Adjust endpoint to match your CPT and ACF setup
    this.WpServicesService.getAllCompanies().subscribe({
      next: (data) => {
        this.companies = data;
        this.companies.forEach(company => {
          console.log(company.acf?.company_city);
        });
        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  applyFilters() {
    const { type, city, category, search } = this.filterForm.value;
    this.filteredCompanies = this.companies.filter(company => {
      let matches = true;
      if (type && company.type !== type) matches = false;
      if (city && company.acf?.company_city && !company.acf.company_city.toLowerCase().includes(city.toLowerCase())) matches = false;
      if (category && company.acf?.business_category && !company.acf.business_category.toLowerCase().includes(category.toLowerCase())) matches = false;
      if (search && company.title?.rendered && !company.title.rendered.toLowerCase().includes(search.toLowerCase())) matches = false;
      return matches;
    });
  }

}
