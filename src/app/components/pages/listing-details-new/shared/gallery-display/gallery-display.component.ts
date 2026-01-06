import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges, ElementRef, ViewChild } from '@angular/core';
import { CompanyData, UserData, UserType } from '../../container/listing-details-container.component';
import { ProfileFeatures, ProfileFeaturesService } from '../../services/profile-features.service';
import { HttpClient, HttpEventType } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';

interface GalleryPhoto {
  id: string | number;
  url: string;
  alt: string;
  type: 'cover' | 'logo' | 'gallery';
}

interface GalleryInfo {
  profile_type: string;
  max_photos: number;
  current_count: number;
  remaining_slots: number;
  can_upload: boolean;
}

@Component({
  selector: 'app-gallery-display',
  templateUrl: './gallery-display.component.html',
  styleUrls: ['./gallery-display.component.scss']
})
export class GalleryDisplayComponent implements OnInit, OnChanges {
  @Input() company: CompanyData | null = null;
  @Input() currentUser: UserData | null = null;
  @Input() userType: UserType = 'guest';
  @Input() profileFeatures: ProfileFeatures | null = null;
  @Output() galleryUpdated = new EventEmitter<void>();
  
  @ViewChild('fileInput', { static: false }) fileInput!: ElementRef<HTMLInputElement>;

  // Slider properties
  currentSlide = 0;
  isSliderActive = false;
  allPhotos: GalleryPhoto[] = [];
  visiblePhotos: GalleryPhoto[] = [];
  
  // Gallery info from backend
  galleryInfo: GalleryInfo | null = null;
  
  // Upload properties
  isUploading = false;
  uploadProgress = 0;
  uploadError: string | null = null;
  
  // Access limits
  physicalPersonMaxPhotos = 2;

  constructor(
    private http: HttpClient,
    private profileFeaturesService: ProfileFeaturesService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    console.log('ngOnInit - company:', this.company?.id);
    if (this.company) {
      this.loadGalleryData();
      this.loadGalleryInfo();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('ngOnChanges triggered:', changes);
    
    // Reload gallery data when company input changes
    if (changes['company'] && !changes['company'].firstChange && this.company) {
      console.log('Company changed, reloading gallery data');
      this.loadGalleryData();
      this.loadGalleryInfo();
    }
    
    // Handle initial load when company is first set
    if (changes['company'] && changes['company'].firstChange && this.company) {
      console.log('Company first set, loading gallery data');
      this.loadGalleryData();
      this.loadGalleryInfo();
    }
  }

  private loadGalleryData(): void {
    if (!this.company) {
      console.log('loadGalleryData: No company data available');
      return;
    }
    
    console.log('=== Loading gallery data ===');
    console.log('Company ID:', this.company.id);
    console.log('Company ACF:', this.company.acf);
    console.log('Gallery photos raw:', this.company.acf?.gallery_photos);
    console.log('Is array?', Array.isArray(this.company.acf?.gallery_photos));
    
    this.allPhotos = [];
    
    // Only add gallery photos (cover and logo are already visible on profile)
    if (this.company.acf?.gallery_photos && Array.isArray(this.company.acf.gallery_photos)) {
      console.log('Gallery photos array length:', this.company.acf.gallery_photos.length);
      
      this.company.acf.gallery_photos.forEach((photo: any, index: number) => {
        console.log(`Processing photo ${index}:`, photo);
        
        if (photo && photo.url) {
          this.allPhotos.push({
            id: photo.id || `gallery_${index}`,
            url: photo.url,
            alt: photo.alt || `Gallery Image ${index + 1}`,
            type: 'gallery'
          });
          console.log(`✓ Added photo ${index} with ID:`, photo.id);
        } else {
          console.warn(`✗ Photo ${index} missing URL:`, photo);
        }
      });
    } else {
      console.log('Gallery photos not found or not an array');
    }
    
    console.log('=== Gallery loading complete ===');
    console.log('Total photos loaded:', this.allPhotos.length);
    console.log('All photos:', this.allPhotos);
    
    this.setVisiblePhotos();
    console.log('Visible photos count:', this.visiblePhotos.length);
  }

  private setVisiblePhotos(): void {
    if (this.userType === 'guest') {
      // Guest sees blurred gallery - no access to actual photos
      this.visiblePhotos = [];
    } else if (this.userType === 'physical-person') {
      // Physical person can see only first 2 photos
      this.visiblePhotos = this.allPhotos.slice(0, this.physicalPersonMaxPhotos);
    } else {
      // Profile creators and company owners see all photos
      this.visiblePhotos = [...this.allPhotos];
    }
  }

  private loadGalleryInfo(): void {
    if (!this.company) return;
    
    this.http.get<any>(`https://cp.markodjokic.com/wp-json/custom/v1/gallery/info/${this.company.id}`)
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.galleryInfo = response.data;
          }
        },
        error: (error) => {
          console.error('Failed to load gallery info:', error);
        }
      });
  }

  // Gallery display methods
  hasGallery(): boolean {
    return this.allPhotos.length > 0;
  }

  canShowGallery(): boolean {
    // Physical person can always see gallery (limited to 2 photos)
    if (this.userType === 'physical-person') {
      return true;
    }
    
    // Use profileFeatures if available, otherwise fallback to galleryInfo
    if (this.profileFeatures) {
      return this.profileFeatures.hasGallery;
    }
    if (!this.galleryInfo) return true;
    return this.galleryInfo.profile_type !== 'basic_profile';
  }

  canUploadPhotos(): boolean {
    // Use profileFeatures if available
    if (this.profileFeatures && this.userType === 'company-owner') {
      const currentCount = this.galleryInfo?.current_count || 0;
      return this.profileFeatures.maxGalleryPhotos > 0 && 
             currentCount < this.profileFeatures.maxGalleryPhotos;
    }
    return this.userType === 'company-owner' && 
           this.galleryInfo?.can_upload === true;
  }

  canDeletePhotos(): boolean {
    // Owner can delete photos if they have gallery feature
    if (this.userType === 'company-owner') {
      if (this.profileFeatures) {
        return this.profileFeatures.maxGalleryPhotos > 0;
      }
      if (this.galleryInfo) {
        return this.galleryInfo.max_photos > 0;
      }
    }
    return false;
  }

  getGalleryTitle(): string {
    // Use profileFeatures if available
    if (this.profileFeatures && this.galleryInfo) {
      return `Gallery (${this.galleryInfo.current_count}/${this.profileFeatures.maxGalleryPhotos})`;
    }
    
    if (!this.galleryInfo) return 'Gallery';
    
    switch (this.galleryInfo.profile_type) {
      case 'standard_profile':
        return `Gallery (${this.galleryInfo.current_count}/${this.galleryInfo.max_photos})`;
      case 'premium_profile':
        return `Gallery (${this.galleryInfo.current_count}/${this.galleryInfo.max_photos})`;
      default:
        return 'Gallery';
    }
  }

  getProfileUpgradeMessage(): string {
    // Use profileFeatures if available
    if (this.profileFeatures) {
      if (this.profileFeatures.profileType === 'basic_profile') {
        return 'Nadogradite profil da biste koristili galeriju slika';
      }
      if (this.profileFeatures.profileType === 'standard_profile' && 
          this.galleryInfo?.remaining_slots === 0) {
        return 'Nadogradite na Premium za više slika (do 15)';
      }
      return '';
    }
    
    // Fallback to old logic
    if (!this.galleryInfo) return '';
    
    switch (this.galleryInfo.profile_type) {
      case 'basic_profile':
        return 'Nadogradite profil da biste koristili galeriju slika';
      case 'standard_profile':
        return this.galleryInfo.remaining_slots === 0 ? 
          'Nadogradite na Premium za više slika (do 15)' : '';
      default:
        return '';
    }
  }

  getUpgradeSuggestions(): string[] {
    const profileType = this.profileFeatures?.profileType || 
                        this.galleryInfo?.profile_type || 
                        'basic_profile';
    return this.profileFeaturesService.getUpgradeSuggestions(profileType);
  }

  shouldShowUpgradeNotice(): boolean {
    return this.userType === 'company-owner' && 
           (this.profileFeatures?.profileType === 'basic_profile' || 
            this.galleryInfo?.profile_type === 'basic_profile');
  }

  // Slider methods
  openSlider(photoIndex: number): void {
    this.currentSlide = photoIndex;
    this.isSliderActive = true;
    document.body.style.overflow = 'hidden';
  }

  closeSlider(): void {
    this.isSliderActive = false;
    document.body.style.overflow = 'auto';
  }

  nextSlide(): void {
    this.currentSlide = (this.currentSlide + 1) % this.visiblePhotos.length;
  }

  prevSlide(): void {
    this.currentSlide = this.currentSlide === 0 ? 
      this.visiblePhotos.length - 1 : 
      this.currentSlide - 1;
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
  }

  // Upload methods
  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    
    const file = input.files[0];
    this.uploadPhoto(file);
  }

  private uploadPhoto(file: File): void {
    if (!this.company) return;
    
    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      this.uploadError = 'Only PNG, JPEG, and JPG files are allowed.';
      console.error('Invalid file type:', file.type);
      return;
    }
    
    // Validate file size (5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      this.uploadError = 'File size must be less than 5MB.';
      console.error('File too large:', file.size);
      return;
    }
    
    this.isUploading = true;
    this.uploadProgress = 0;
    this.uploadError = null;
    
    const formData = new FormData();
    formData.append('photo', file);
    formData.append('company_id', this.company.id.toString());
    
    console.log('Starting upload for company:', this.company.id);
    console.log('File details:', {
      name: file.name,
      type: file.type,
      size: file.size
    });
    
    this.http.post<any>('https://cp.markodjokic.com/wp-json/custom/v1/gallery/upload', formData, {
      reportProgress: true,
      observe: 'events'
    }).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress = Math.round(100 * event.loaded / event.total);
          console.log('Upload progress:', this.uploadProgress + '%');
        } else if (event.type === HttpEventType.Response) {
          console.log('Upload response:', event.body);
          
          const response = event.body;
          if (response.success && response.data && response.data.photo) {
            // Add new photo to the gallery immediately
            const newPhoto: GalleryPhoto = {
              id: response.data.photo.id,
              url: response.data.photo.url,
              alt: response.data.photo.alt || 'Gallery Image',
              type: 'gallery'
            };
            
            // Add to allPhotos array
            this.allPhotos.push(newPhoto);
            
            // Update visible photos based on user type
            this.setVisiblePhotos();
            
            // Update gallery info
            if (this.galleryInfo) {
              this.galleryInfo.current_count = response.data.gallery_count || this.galleryInfo.current_count + 1;
              this.galleryInfo.remaining_slots = response.data.remaining_slots || this.galleryInfo.remaining_slots - 1;
              this.galleryInfo.can_upload = this.galleryInfo.remaining_slots > 0;
            }
            
            // Show success notification
            const remainingSlots = this.galleryInfo?.remaining_slots || 0;
            if (remainingSlots > 0) {
              this.toastr.success(
                `Fotografija je uspešno dodata! Preostalo mesta: ${remainingSlots}`,
                'Uspeh!'
              );
            } else {
              this.toastr.success(
                'Fotografija je uspešno dodata! Dostigli ste maksimalan broj fotografija.',
                'Galerija popunjena!'
              );
            }
            
            console.log('Gallery updated:', {
              totalPhotos: this.allPhotos.length,
              visiblePhotos: this.visiblePhotos.length,
              galleryInfo: this.galleryInfo
            });
          }
          
          this.isUploading = false;
          this.uploadProgress = 0;
          
          // Reset file input
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
          }
          
          // Emit event to parent (for full reload if needed)
          this.galleryUpdated.emit();
        }
      },
      error: (error) => {
        console.error('Upload error:', error);
        console.error('Error status:', error.status);
        console.error('Error message:', error.error);
        
        this.isUploading = false;
        this.uploadProgress = 0;
        
        // Extract error message
        let errorMessage = 'Upload failed. Please try again.';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.error?.data?.message) {
          errorMessage = error.error.data.message;
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        this.uploadError = errorMessage;
        
        // Show error notification
        this.toastr.error(errorMessage, 'Greška pri dodavanju fotografije');
        
        // Reset file input
        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      }
    });
  }

  deletePhoto(photoId: string | number): void {
    if (!this.company || !confirm('Da li ste sigurni da želite da obrišete ovu fotografiju?')) return;
    
    console.log('Deleting photo:', photoId);
    
    this.http.delete<any>(`https://cp.markodjokic.com/wp-json/custom/v1/gallery/delete/${this.company.id}/${photoId}`)
      .subscribe({
        next: (response: any) => {
          console.log('Delete response:', response);
          
          if (response.success) {
            // Remove photo from allPhotos array immediately
            const photoIndex = this.allPhotos.findIndex(p => p.id === photoId);
            if (photoIndex !== -1) {
              this.allPhotos.splice(photoIndex, 1);
              
              // Update visible photos
              this.setVisiblePhotos();
              
              // Update gallery info
              if (this.galleryInfo) {
                this.galleryInfo.current_count = response.data?.gallery_count || this.galleryInfo.current_count - 1;
                this.galleryInfo.remaining_slots = this.galleryInfo.max_photos - this.galleryInfo.current_count;
                this.galleryInfo.can_upload = this.galleryInfo.remaining_slots > 0;
              }
              
              // Show success notification
              this.toastr.success(
                `Fotografija je uspešno obrisana! Preostalo mesta: ${this.galleryInfo?.remaining_slots || 0}`,
                'Obrisano!'
              );
              
              console.log('Gallery updated after delete:', {
                totalPhotos: this.allPhotos.length,
                visiblePhotos: this.visiblePhotos.length,
                galleryInfo: this.galleryInfo
              });
              
              // Close slider if it was open and we deleted the current photo
              if (this.isSliderActive && this.currentSlide >= this.visiblePhotos.length) {
                if (this.visiblePhotos.length === 0) {
                  this.closeSlider();
                } else {
                  this.currentSlide = this.visiblePhotos.length - 1;
                }
              }
            }
            
            // Emit event to parent
            this.galleryUpdated.emit();
          }
        },
        error: (error) => {
          console.error('Failed to delete photo:', error);
          const errorMessage = error.error?.message || error.error?.data?.message || 'Greška pri brisanju fotografije';
          this.uploadError = errorMessage;
        }
      });
  }

  // Helper methods
  isGuestWithBlurredAccess(): boolean {
    return this.userType === 'guest' && this.allPhotos.length > 0;
  }

  isPhysicalPersonWithLimitedAccess(): boolean {
    return this.userType === 'physical-person' && this.allPhotos.length > this.physicalPersonMaxPhotos;
  }

  getHiddenPhotosCount(): number {
    if (this.userType === 'guest') {
      return this.allPhotos.length; // All photos are hidden for guests
    } else if (this.userType === 'physical-person') {
      return Math.max(0, this.allPhotos.length - this.physicalPersonMaxPhotos);
    }
    return 0;
  }

  onKeyDown(event: KeyboardEvent): void {
    if (!this.isSliderActive) return;
    
    switch (event.key) {
      case 'Escape':
        this.closeSlider();
        break;
      case 'ArrowRight':
        this.nextSlide();
        break;
      case 'ArrowLeft':
        this.prevSlide();
        break;
    }
  }

  trackByPhotoId(index: number, photo: GalleryPhoto): string | number {
    return photo.id;
  }
}