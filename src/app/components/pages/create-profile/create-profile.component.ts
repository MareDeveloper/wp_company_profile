import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { FormBuilder, Validators, FormGroup } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ProfileService } from 'src/app/profile.service';

@Component({
  selector: 'app-create-profile',
  templateUrl: './create-profile.component.html',
  styleUrls: ['./create-profile.component.scss']
})
export class CreateProfileComponent implements OnInit {

  profileForm!: FormGroup;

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
    { id: 3, name: 'Premium' },
    { id: 3, name: 'Fizicko lice' },
  ];

  logoFile: File | null = null;
  coverFile: File | null = null;

  loading = false;
  successMsg = '';
  errorMsg = '';

  profileData: any
  selectedProfile: any

  constructor(
    private fb: FormBuilder,
    private profile: ProfileService,
    private toaser: ToastrService
  ) {}

  ngOnInit(): void {
    this.profileForm = this.fb.group({
      company_country: ['', Validators.required],
      company_category: ['', Validators.required],
      company_first_name: ['', Validators.required],
      company_last_name: ['', Validators.required],
      company_phone: ['', Validators.required],
      company_name: ['', Validators.required],
      company_website: ['', Validators.required],
      company_address: ['', Validators.required],
      company_city: ['', Validators.required],
      company_pib: ['', Validators.required],
      company_email: ['', [Validators.required, Validators.email]],
      company_about: ['', Validators.required],
      company_offers: ['', Validators.required],
      company_profile_type: ['', Validators.required],
      company_logo_img: [null, Validators.required],
      company_cover_img: [null, Validators.required],
      company_buying: ['']
    });

    // Get profile type
    this.profileData = this.profileForm.value
    this.selectedProfile = this.profileData.company_profile_type

    this.profileForm.statusChanges.subscribe(() => {
      if (this.profileForm.invalid) {
        const invalid = Object.entries(this.profileForm.controls)
          .filter(([_, ctrl]) => ctrl.invalid)
          .map(([name, ctrl]) => ({ name, errors: ctrl.errors }));
        console.log('Nevalidna polja:', invalid);
      }
    });
  }

   onSelectFile(type: 'logo' | 'cover', evt: Event) {
    const f = (evt.target as HTMLInputElement).files?.[0] ?? null;
    if (!f) return;

    if (type === 'logo') {
      this.logoFile = f;
      this.profileForm.get('company_logo_img')?.setValue(f);
    }
    if (type === 'cover') {
      this.coverFile = f;
      this.profileForm.get('company_cover_img')?.setValue(f);
    } 
  }

  onSelectChange(ctrlName: string, evt: Event) {
    const value = (evt.target as HTMLSelectElement).value;
    const ctrl  = this.profileForm.get(ctrlName);
    ctrl?.setValue(value);
    ctrl?.markAsDirty();
  }

  // async onSubmit() {
  //   if(this.profileForm.invalid || !this.logoFile || !this.coverFile) {
  //     return;
  //   }

  //   this.loading = true
  //   this.errorMsg = ''
  //   this.successMsg = 'Uspesno kreiranje profila'

  //   try {
  //     const uploads: { [k: string]: any } = {};
  //   for (const [key, file] of [
  //     ['logo', this.logoFile],
  //     ['cover', this.coverFile],
  //   ] as const) {
  //     if (file) {
  //       const res  = await firstValueFrom(this.profile.uploadMedia(file));
  //       uploads[key] = res.id;
  //     }
  //   }

  //   const dto = {
  //     ...this.profileForm.value,
  //     company_logo_id: uploads.logo,
  //     company_cover_id: uploads.cover,
  //   };

  //   await firstValueFrom(this.profile.createProfileBasic(dto));
  //   console.log('Profile data: ',  dto)

  //   this.successMsg = `Pdaci profila su uspesno sacuvani, prosledjujemo Vas na formu za uplatu profila ${this.selectedProfile}`;
  //   this.toaser.success(this.successMsg)
  //   console.log(this.successMsg)

  //   this.profileForm.reset();
  //   this.logoFile = this.coverFile = null;

  //   } catch (err: any) {
  //     console.error(err);
  //     this.errorMsg = 'Greška pri slanju: ' + (err.error?.message ?? err.statusText);
  //     console.error(this.errorMsg)

  //   } finally {
  //     this.loading = false;
  //   }
  // }


  async onSubmit() {
  if (this.profileForm.invalid || !this.logoFile || !this.coverFile) return;

  this.loading = true;
  this.errorMsg = '';
  this.successMsg = 'Prosleđivanje na plaćanje...';

  try {
    const uploads: { [k: string]: any } = {};
    for (const [key, file] of [
      ['logo', this.logoFile],
      ['cover', this.coverFile],
    ] as const) {
      if (file) {
        const res = await firstValueFrom(this.profile.uploadMedia(file));
        uploads[key] = res.id;
      }
    }

    const dto = {
      ...this.profileForm.value,
      company_logo_id: uploads.logo,
      company_cover_id: uploads.cover,
    };

    // 🧠 1. Čuvamo sve podatke u sessionStorage
    sessionStorage.setItem('pending_profile', JSON.stringify(dto));

    // 🧠 2. Na osnovu profila šaljemo korisnika na odgovarajući PMS checkout URL
    const levelMap: any = {
      'Jednostavan': 'basic',
      'Standard': 'standard',
      'Premium': 'premium'
    };

    const level = levelMap[dto.company_profile_type];
    if (!level) throw new Error('Nepoznat tip profila');

    window.location.href = `https://cp.markodjokic.com/checkout/?level=${level}`;

  } catch (err: any) {
    console.error(err);
    this.errorMsg = 'Greška pri pripremi podataka: ' + (err.error?.message ?? err.statusText);
  } finally {
    this.loading = false;
  }
}
}