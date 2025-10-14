import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { WpServicesService } from 'src/app/wp-services.service';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-listing',
  templateUrl: './listing.component.html',
  styleUrls: ['./listing.component.scss']
})
export class ListingComponent implements OnInit {
  filterForm: FormGroup;
  companies: any[] = [];
  filteredCompanies: any[] = [];
  paginatedCompanies: any[] = [];
  loading = false;
  filtering = false;
  pendingDisplayChange = false;
  
  // Pagination
  currentPage = 1;
  itemsPerPage = 10;
  totalPages = 0;
  
  // Sorting
  sortBy = 'name';
  sortOrder: 'asc' | 'desc' = 'asc';

  constructor(
    private fb: FormBuilder, 
    private WpServicesService: WpServicesService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.filterForm = this.fb.group({
      city: [''],
      category: [''],
      search: [''],
      sortBy: ['name']
    });
  }

  ngOnInit(): void {
    this.loadFiltersFromUrl();
    this.fetchCompanies();
    
    // Set up form change subscription with debouncing
    this.filterForm.valueChanges
      .pipe(
        debounceTime(400), // Wait 400ms after user stops typing
        distinctUntilChanged() // Only emit when values actually change
      )
      .subscribe((formValue) => {
        console.log('Form value changed (debounced):', formValue);
        
        // Check if display type will change
        const currentDisplayType = this.getDisplayType();
        this.filtering = true; // Show filtering spinner
        this.pendingDisplayChange = true; // Show pending state for display changes
        
        // Apply filters after a short delay to show the spinner
        setTimeout(() => {
          this.applyFilters();
          this.updateUrl();
          this.filtering = false; // Hide filtering spinner
          
          // Keep pending state a bit longer for smooth transition
          setTimeout(() => {
            this.pendingDisplayChange = false;
          }, 300);
        }, 200);
      });
  }
  
  loadFiltersFromUrl() {
    const params = this.route.snapshot.queryParams;
    
    this.filterForm.patchValue({
      city: params['city'] || '',
      category: params['category'] || '',
      search: params['search'] || '',
      sortBy: params['sortBy'] || 'name'
    });
    
    this.sortOrder = params['sortOrder'] === 'desc' ? 'desc' : 'asc';
    this.currentPage = parseInt(params['page']) || 1;
  }
  
  updateUrl() {
    const formValue = this.filterForm.value;
    const queryParams: any = {};
    
    // Only add non-empty values to URL
    if (formValue.city) queryParams.city = formValue.city;
    if (formValue.category) queryParams.category = formValue.category;
    if (formValue.search) queryParams.search = formValue.search;
    if (formValue.sortBy !== 'name') queryParams.sortBy = formValue.sortBy;
    if (this.sortOrder !== 'asc') queryParams.sortOrder = this.sortOrder;
    if (this.currentPage !== 1) queryParams.page = this.currentPage;
    
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: queryParams,
      queryParamsHandling: 'merge'
    });
  }

  fetchCompanies() {
    this.loading = true;
    // Adjust endpoint to match your CPT and ACF setup
    this.WpServicesService.getAllCompanies().subscribe({
      next: (data) => {
        this.companies = data;
        console.log('Total companies loaded:', this.companies.length);
        if (this.companies.length > 0) {
          console.log('First company sample:', this.companies[0]);
          console.log('Company title structure:', this.companies[0].title);
          console.log('Company name for search:', this.companies[0].title?.rendered || this.companies[0].title || 'NO TITLE FOUND');
        }
        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  applyFilters() {
    const { city, category, search, sortBy } = this.filterForm.value;
    
    console.log('Filter values:', { city, category, search, sortBy });
    console.log('Companies available:', this.companies.length);
    
    // If no companies loaded yet, return early
    if (!this.companies || this.companies.length === 0) {
      console.log('No companies to filter');
      this.filteredCompanies = [];
      this.updatePagination();
      this.filtering = false;
      return;
    }
    
    // Filter companies
    this.filteredCompanies = this.companies.filter(company => {
      let matches = true;
      
      // City filter
      if (city && city.trim()) {
        const companyCity = company.acf?.company_city || '';
        if (!companyCity.toLowerCase().includes(city.toLowerCase().trim())) {
          matches = false;
        }
      }
      
      // Category filter
      if (category && category.trim()) {
        const companyCategory = company.acf?.business_category || '';
        if (!companyCategory.toLowerCase().includes(category.toLowerCase().trim())) {
          matches = false;
        }
      }
      
      // Search filter (company name)
      if (search && search.trim()) {
        // Handle both formats: title.rendered (expected) or title (actual from API)
        const companyName = company.title?.rendered || company.title || company.name || '';
        const searchTerm = search.toLowerCase().trim();
        const companyNameLower = companyName.toLowerCase();
        
        if (!companyNameLower.includes(searchTerm)) {
          matches = false;
        }
      }
      
      return matches;
    });
    
    // Sort companies
    if (sortBy) {
      this.sortBy = sortBy;
      this.sortCompanies();
    }
    
    // Reset pagination
    this.currentPage = 1;
    this.updatePagination();
    
    // Ensure filtering state is reset
    this.filtering = false;
  }
  
  sortCompanies() {
    this.filteredCompanies.sort((a, b) => {
      let valueA, valueB;
      
      switch (this.sortBy) {
        case 'name':
          valueA = (a.title?.rendered || a.title || '').toLowerCase();
          valueB = (b.title?.rendered || b.title || '').toLowerCase();
          break;
        case 'city':
          valueA = a.acf?.company_city?.toLowerCase() || '';
          valueB = b.acf?.company_city?.toLowerCase() || '';
          break;
        case 'category':
          valueA = a.acf?.business_category?.toLowerCase() || '';
          valueB = b.acf?.business_category?.toLowerCase() || '';
          break;
        case 'date':
          valueA = new Date(a.date);
          valueB = new Date(b.date);
          break;
        default:
          return 0;
      }
      
      if (valueA < valueB) return this.sortOrder === 'asc' ? -1 : 1;
      if (valueA > valueB) return this.sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    
    this.updatePagination();
  }
  
  updatePagination() {
    this.totalPages = Math.ceil(this.filteredCompanies.length / this.itemsPerPage);
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    this.paginatedCompanies = this.filteredCompanies.slice(startIndex, endIndex);
  }
  
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagination();
      this.updateUrl();
    }
  }
  
  toggleSortOrder() {
    this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    this.sortCompanies();
    this.updateUrl();
  }

  clearFilters() {
    this.filtering = true; // Show spinner while clearing
    this.pendingDisplayChange = true; // Show pending display change
    
    this.filterForm.reset({
      city: '',
      category: '',
      search: '',
      sortBy: 'name'
    });
    this.sortOrder = 'asc';
    this.currentPage = 1;
    
    // Clear URL parameters
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {}
    });
    
    // Apply filters to show all companies and hide spinners
    setTimeout(() => {
      this.applyFilters();
      setTimeout(() => {
        this.pendingDisplayChange = false;
      }, 300);
    }, 100);
  }

  /**
   * Determines what information to show as primary based on user's search criteria
   */
  getPrimaryDisplayInfo(company: any): string {
    const { search, city, category } = this.filterForm.value;
    
    // If user is searching by company name, show the company name
    if (search && search.trim()) {
      const companyName = company.title?.rendered || company.title || company.name;
      return companyName || 'Naziv kompanije';
    }
    
    // If user is searching by city, show the city
    if (city && city.trim()) {
      const companyCity = company.acf?.company_city;
      return companyCity || 'Lokacija';
    }
    
    // If user is searching by category, show category (same as default)
    // Default: always show business category (primary information)
    const businessCategory = company.acf?.business_category;
    return businessCategory || 'Poslovna kategorija';
  }

  /**
   * Gets the display type for styling/context
   */
  getDisplayType(): string {
    const { search, city, category } = this.filterForm.value;
    
    if (search && search.trim()) return 'company-name';
    if (city && city.trim()) return 'city';
    return 'category'; // default
  }

}
