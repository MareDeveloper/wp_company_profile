import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ProfileService } from 'src/app/profile.service';
import { map, forkJoin } from 'rxjs';

interface Country {
  id: number,
  name: string
}

interface category {
  id: number
  name: string
}

@Component({
  selector: 'app-create-profile',
  templateUrl: './create-profile.component.html',
  styleUrls: ['./create-profile.component.scss']
})
export class CreateProfileComponent implements OnInit {

  // profileForm!: FormGroup;
  selectedCountry: string = ''
  selectedCategory: string = ''
  selectedProfile: string = ''
  @ViewChild('country') country!: ElementRef;

  countries = [
    { id: 1, name: 'Srbija' },
    { id: 2, name: 'Crna Gora' },
    { id: 3, name: 'Bosna i Hercegovina' },
    { id: 4, name: 'Hrvatska' },
    { id: 5, name: 'Makedonija' },
    { id: 6, name: 'Slovenija' }
  ];

  bussinesCategory = [
    { id: 1, name: 'Auto industrija' },
    { id: 2, name: 'Prodaja i trgovina' },
    { id: 3, name: 'Turizam i ugostiteljstvo' },
    { id: 4, name: 'Tehnicke usluge i odrzavanje' },
    { id: 5, name: 'Transport i logistika' },
    { id: 6, name: 'Prehrambena tehnologija' },
    { id: 7, name: 'Gradjevina i geodezija' },
    { id: 8, name: 'Saobracaj' },
    { id: 9, name: 'Ekonomija i menadzment' },
    { id: 10, name: 'Masinstvo' },
    { id: 11, name: 'Elektrotehnika' },
    { id: 12, name: 'Medicina i zdravstvo' },
    { id: 13, name: 'Poslovi i proizvodnja' },
    { id: 14, name: 'Tehnologija i metalurgija' },
    { id: 15, name: 'Telekomunikacija' },
    { id: 16, name: 'Lingvistika i prevodilacke usluge' },
    { id: 17, name: 'Administracija' },
    { id: 18, name: 'Obrazovanje' },
    { id: 19, name: 'Poljuprivreda i Sumarstvo' },
    { id: 20, name: 'Izdavastvo i graficarstvo' },
    { id: 21, name: 'Tekstilna industrija' },
    { id: 22, name: 'Marketing i PR' },
    { id: 23, name: 'Arhitektura' },
    { id: 24, name: 'Finansije' },
    { id: 25, name: 'IT' },
    { id: 26, name: 'Obezbedjenje' },
    { id: 27, name: 'Bankarstvo' },
    { id: 28, name: 'Mediji' },
    { id: 29, name: 'Osiguranje' }
  ];

  profiles = [
    { id: 1, name: 'Jednostavan' },
    { id: 2, name: 'Standard' },
    { id: 3, name: 'Premium' }
  ];

  // imageFiles: { [key: string]: File } = {};
  companyLogoFile: File | null = null;
  companyCoverFile: File | null = null;

  submitted = false;
  isCompanyLogoRequiredError: boolean = false;
  isCompanyCoverRequiredError: boolean = false;

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private toastr: ToastrService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // this.profileForm = this.fb.group({
    //   company_country: ['', Validators.required],
    //   company_category: ['', Validators.required],
    //   company_first_name: ['', Validators.required],
    //   company_last_name: ['', Validators.required],
    //   company_phone: ['', Validators.required],
    //   company_name: ['', Validators.required],
    //   company_website: ['', Validators.required],
    //   company_address: ['', Validators.required],
    //   company_city: ['', Validators.required],
    //   company_pib: ['', Validators.required],
    //   company_email: ['', Validators.required],
    //   company_about: ['', Validators.required],
    //   company_offers: ['', Validators.required],
    //   company_profile_type: ['', Validators.required],
    //   company_logo_img: [null, Validators.required],
    //   company_cover_img: [null, Validators.required],
    //   company_buying: ['']
    // });
  }

  onSubmit(form: NgForm): void {
    this.submitted = true

    this.isCompanyLogoRequiredError = !this.companyLogoFile;
    this.isCompanyCoverRequiredError = !this.companyCoverFile;

    if (form.valid && !this.isCompanyLogoRequiredError && !this.isCompanyCoverRequiredError) {

      if(this.companyLogoFile && this.companyCoverFile) {
        console.log('Company Logo File:', this.companyLogoFile.name, this.companyLogoFile);
        console.log('Company Logo File:', this.companyCoverFile.name, this.companyCoverFile);

        this.profileService.uploadMedia(this.companyLogoFile)
        this.profileService.uploadMedia(this.companyCoverFile)
      }
       else {
        console.warn('No company logo and cover images selected.');
      }
      console.log('Selected Country Name:', this.selectedCountry);
      console.log('Selected Country Name:', this.selectedCategory);

      this.profileService.createProfileBasic(form)

      console.log('Form Submitted!', form.value);
    } else {
      console.log('Form is invalid. Please fill out all required fields.');
       Object.keys(form.controls).forEach(key => {
        const control = form.controls[key];
        control.markAsTouched();
      });
    }

   

    // this.submitted = true;

    // console.log('Form status:', this.profileForm.status);
    // console.log('Form values:', this.profileForm.value);

    // if (this.profileForm.invalid) {
    //   this.profileForm.markAllAsTouched();
    //   this.toastr.error('Molimo popunite sva obavezna polja.');
    //   return;
    // }

    // const formValue = this.profileForm.value;
    // console.log(this.profileForm.value)

    // const uploads = Object.keys(this.imageFiles).map(key =>
    //   this.profileService.uploadMedia(this.imageFiles[key]).pipe(
    //     map(res => ({ key, id: res.id }))
    //   )
    // );

    // forkJoin(uploads).subscribe({
    //   next: uploadResults => {
    //     const mediaIds: { [key: string]: number } = {};
    //     uploadResults.forEach(upload => {
    //       mediaIds[upload.key] = upload.id;
    //     });

    //     const finalData = {
    //       ...formValue,
    //       company_cover: mediaIds.company_cover_img,
    //       company_logo_img: mediaIds.company_logo_img
    //     };

    //     this.profileService.createProfileBasic(finalData).subscribe({
    //       next: res => {
    //         this.toastr.success('Profil uspešno kreiran!');
    //         this.router.navigate(['/']);
    //       },
    //       error: err => {
    //         console.error(err);
    //         this.toastr.error('Greška prilikom kreiranja profila.');
    //       }
    //     });
    //   },
    //   error: err => {
    //     console.error('Upload greška:', err);
    //     this.toastr.error('Greška prilikom slanja slika.');
    //   }
    // });
  }

  onFileChange(event: Event, fieldName: string): void {
    const inputElement = event.target as HTMLInputElement;
    if (inputElement.files && inputElement.files.length > 0) {
      const file = inputElement.files[0]; // Get the first selected file

      switch (fieldName) {
        case 'company_logo_img':
          this.companyLogoFile = file;
          this.isCompanyLogoRequiredError = false;
          console.log('Company logo selected:', file.name);
          break;
        case 'company_cover_img':
          this.companyCoverFile = file;
          this.isCompanyCoverRequiredError = false;
          console.log('Company cover selected:', file.name);
          break;
        // You can add more cases for other file inputs if you have them
        // case 'gallery_image_1':
        //   this.companyGalleryImages[0] = file;
        //   break;
        default:
          console.warn('Unknown file input field:', fieldName);
          break;
      }
    } else {
      // If no file is selected (e.g., user opened dialog and cancelled)
      switch (fieldName) {
        case 'company_logo_img':
          this.companyLogoFile = null;
          this.isCompanyLogoRequiredError = true;
          console.log('Company logo deselected.');
          break;
        
        case 'company_cover_img':
          this.companyCoverFile = null;
          this.isCompanyCoverRequiredError = true;
          console.log('Company cover deselected.');
          break;
      }
    }
  }


  shouldShowNgModelError(control: any): boolean { // Renamed for clarity vs file error
    return control.invalid && (control.dirty || control.touched || this.submitted);
  }

  shouldShowFileError(fieldName: string): boolean {
  if (fieldName) {
    return this.isCompanyLogoRequiredError && this.submitted;
  }
  return false;
}
}

