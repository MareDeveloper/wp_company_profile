import { Component, OnInit } from '@angular/core';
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
  // For sorting days in correct order
  private dayOrder = [
    'Ponedeljak',
    'Utorak',
    'Sreda',
    'Četvrtak',
    'Petak',
    'Subota',
    'Nedelja'
  ];
  isDayAdded(dayName: string): boolean {
    return this.workingHours.some(wh => wh.day === dayName);
  }

  // --- Working days/hours dynamic input ---
  workingHoursForm = this.fb.group({
    selectedWorkingDay: [''],
    workingHourInput: ['']
  });
  workingHours: { day: string, hours: string }[] = [];

  onWorkingDaySelect(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.workingHoursForm.get('selectedWorkingDay')?.setValue(value);
    this.workingHoursForm.get('workingHourInput')?.setValue('');
  }

  addWorkingHour() {
    const day = this.workingHoursForm.get('selectedWorkingDay')?.value;
    let hours = this.workingHoursForm.get('workingHourInput')?.value;
    if (day && hours) {
      // Format hours to always have spaces around '-'
      hours = hours.replace(/\s*-\s*/, ' - ');
      if (!this.workingHours.some(wh => wh.day === day)) {
        this.workingHours.push({ day, hours });
        this.sortWorkingHours();
      }
      this.workingHoursForm.get('selectedWorkingDay')?.setValue('');
      this.workingHoursForm.get('workingHourInput')?.setValue('');
    }
  }
  get selectedWorkingDay() {
    return this.workingHoursForm.get('selectedWorkingDay')?.value;
  }
  get workingHourInput() {
    return this.workingHoursForm.get('workingHourInput')?.value;
  }

  removeWorkingHour(index: number) {
    this.workingHours.splice(index, 1);
    this.sortWorkingHours();
  }

  /**
   * Get the next day in sequence after the given day
   */
  getNextDay(currentDay: string): string | null {
    const currentIndex = this.dayOrder.findIndex(d => d === currentDay);
    if (currentIndex === -1 || currentIndex === this.dayOrder.length - 1) {
      return null; // No next day or it's Sunday
    }
    return this.dayOrder[currentIndex + 1];
  }

  /**
   * Check if we can show "Copy to next day" button
   */
  canCopyToNextDay(day: string): boolean {
    const nextDay = this.getNextDay(day);
    if (!nextDay) return false;
    
    // Check if next day is already added
    return !this.isDayAdded(nextDay);
  }

  /**
   * Copy working hours from current day to next day
   */
  copyToNextDay(currentDay: string, hours: string) {
    const nextDay = this.getNextDay(currentDay);
    if (nextDay && !this.isDayAdded(nextDay)) {
      this.workingHours.push({ day: nextDay, hours });
      this.sortWorkingHours();
      
      // Show success notification
      this.toaser.success(`Vreme kopirano za ${nextDay}`, 'Uspešno');
    }
  }

  private sortWorkingHours() {
    this.workingHours.sort((a, b) => {
      const aIndex = this.dayOrder.findIndex(d => a.day.trim().toLowerCase() === d.toLowerCase());
      const bIndex = this.dayOrder.findIndex(d => b.day.trim().toLowerCase() === d.toLowerCase());
      return aIndex - bIndex;
    });
  }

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

  workingDaysList = [
    { id: 1, name: 'Ponedeljak' },
    { id: 2, name: 'Utorak' },
    { id: 3, name: 'Sreda' },
    { id: 4, name: 'Četvrtak' },
    { id: 5, name: 'Petak' },
    { id: 6, name: 'Subota' },
    { id: 7, name: 'Nedelja' }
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
    private toaser: ToastrService,
    private router: Router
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
      company_buying: [''],
      company_working_hours: [''],
      bank_account_number: ['', Validators.required],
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

  async onSubmit() {
  if (this.profileForm.invalid || !this.logoFile || !this.coverFile) return;
  // Add working hours to form value for backend (as plain text for ACF textarea)
  const workingHoursText = this.workingHours
    .map(wh => `${wh.day.trim()} ${wh.hours}`)
    .join('\n');
  this.profileForm.get('company_working_hours')?.setValue(workingHoursText);

    this.loading = true;
    this.errorMsg = '';
    this.successMsg = '';

    try {
      // Upload logo and cover in parallel for speed
      const uploadTasks = [
        this.logoFile ? firstValueFrom(this.profile.uploadMedia(this.logoFile)) : Promise.resolve(null),
        this.coverFile ? firstValueFrom(this.profile.uploadMedia(this.coverFile)) : Promise.resolve(null)
      ];
      const [logoRes, coverRes] = await Promise.all(uploadTasks);
      const uploads: { [k: string]: any } = {
        logo: logoRes ? logoRes.id : null,
        cover: coverRes ? coverRes.id : null
      };

      const dto = {
        ...this.profileForm.value,
        company_logo_id: uploads.logo,
        company_cover_id: uploads.cover,
      };

      const profileTypeMap: any = {
        'Jednostavan': 'basic_profile',
        'Standard': 'standard_profile',
        'Premium': 'premium_profile'
      };
      const profile_type = profileTypeMap[dto.company_profile_type];

      const acf_fields = {
        title: `Company name: ${dto.company_name}`,
        content: `
          <p><strong>Profil:</strong> ${dto.company_profile_type}</p>
          <p><strong>Država:</strong> ${dto.company_country}</p>
          <p><strong>Ime:</strong> ${dto.company_first_name}</p>
          <p><strong>Prezime:</strong> ${dto.company_last_name}</p>
          <p><strong>Telefon:</strong> ${dto.company_phone}</p>
          <p><strong>Adresa:</strong> ${dto.company_address}</p>
          <p><strong>Grad:</strong> ${dto.company_city}</p>
          <p><strong>Email:</strong> ${dto.company_email}</p>
          <p><strong>PIB:</strong> ${dto.company_pib}</p>
          <p><strong>O nama:</strong> ${dto.company_about}</p>
          <p><strong>Nudi:</strong> ${dto.company_offers}</p>
          <p><strong>Kupuje:</strong> ${dto.company_buying}</p>
          <p><strong>Vebsajt:</strong> ${dto.company_website}</p>
          <p><strong>Kategorija:</strong> ${dto.company_category}</p>
          <p><strong>Radno vreme:</strong> ${dto.company_working_hours}</p>
          <p><strong>Cover slika:</strong> ${dto.company_cover_id}</p>
          <p><strong>Logo:</strong> ${dto.company_logo_id}</p>
        `,

        countrySelected: dto.company_country,
        company_name: dto.company_name,
        first_name: dto.company_first_name,
        last_name: dto.company_last_name,
        company_phone: dto.company_phone?.toString(),
        company_address: dto.company_address,
        company_city: dto.company_city,
        company_email: dto.company_email,
        company_pib: dto.company_pib,
        about_company: dto.company_about,
        company_offers: dto.company_offers,
        company_buying: dto.company_buying,
        company_website2: dto.company_website?.toString(),
        business_category: dto.company_category,
        profile_type: dto.company_profile_type,
        company_logo: dto.company_logo_id,
        cover_image: dto.company_cover_id,
        company_working_hours: this.profileForm.get('company_working_hours')?.value,
        bank_account_number: dto.bank_account_number
      };

      this.profile.createProfileCustom({
        profile_type,
        company_name: dto.company_name,
        acf_fields
      }).subscribe({
        next: (res) => {
          this.toaser.success('Uspešno kreiran profil. Bićete obavešteni kada bude aktiviran.');
          this.successMsg = 'Prosleđivanje na stranicu za uplatu...';
          this.errorMsg = '';
          localStorage.setItem('pending_profile', JSON.stringify(acf_fields));
          this.router.navigate(['/checkout']);
        },
        error: (err) => {
          this.errorMsg = 'Greška pri kreiranju profila: ' + (err.error?.message ?? err.statusText);
        }
      });

    } catch (err: any) {
      this.errorMsg = 'Greška pri pripremi podataka: ' + (err.error?.message ?? err.statusText);
    } finally {
      this.loading = false;
    }
  }
}