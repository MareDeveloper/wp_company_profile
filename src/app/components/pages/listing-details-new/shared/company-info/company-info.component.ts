import { Component, Input, OnInit } from '@angular/core';
import { CompanyData } from '../../container/listing-details-container.component';

@Component({
  selector: 'app-company-info',
  templateUrl: './company-info.component.html',
  styleUrls: ['./company-info.component.scss']
})
export class CompanyInfoComponent implements OnInit {
  @Input() company: CompanyData | null = null;
  @Input() showFullInfo: boolean = false; // Shows 'O kompaniji' section
  @Input() showAddress: boolean = false;
  @Input() showMap: boolean = false;
  @Input() blurOffersAndBuying: boolean = false; // For physical-person to blur 'Šta nudimo' and 'Šta tražimo'

  ngOnInit(): void {
    console.log('CompanyInfo - showFullInfo:', this.showFullInfo);
    console.log('CompanyInfo - showAddress:', this.showAddress);
    console.log('CompanyInfo - showMap:', this.showMap);
    console.log('CompanyInfo - blurOffersAndBuying:', this.blurOffersAndBuying);
  }

  getAcfValue(fieldName: string, fallback: string = ''): string {
    return this.company?.acf?.[fieldName] || fallback;
  }

  getFormattedAddress(): string {
    if (!this.showAddress) return '';
    
    const address = this.getAcfValue('company_address');
    const city = this.getAcfValue('company_city');
    const country = this.getAcfValue('countrySelected');
    
    return [address, city, country].filter(Boolean).join(', ');
  }

  getBlurredText(text: string): string {
    if (!text) return 'Informacije dostupne nakon registracije...';
    if (text.length <= 50) {
      return '•'.repeat(50);
    }
    const preview = text.substring(0, 20);
    return preview + '•'.repeat(30) + '...';
  }

  getCompanyStatus(): string {
    if (!this.company) return 'Učitava...';
    
    const registrationDate = new Date(this.company.date);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    if (registrationDate > sixMonthsAgo) {
      return 'Novo';
    }
    
    const companyBuying = this.getAcfValue('company_buying');
    if (companyBuying && companyBuying.trim().length > 10) {
      return 'Aktivno traži saradnju';
    }
    
    return 'Aktivan';
  }

  getCompanyStatusClass(): string {
    const status = this.getCompanyStatus();
    switch (status) {
      case 'Novo':
        return 'status-new';
      case 'Aktivno traži saradnju':
        return 'status-seeking';
      default:
        return 'status-active';
    }
  }

  // Parse working hours from backend text format
  parseWorkingHours(): { day: string, hours: string }[] {
    try {
      const workingHoursText = this.company?.acf?.company_working_hours;
      if (!workingHoursText || typeof workingHoursText !== 'string') {
        return [];
      }

      const lines = workingHoursText.split('\n').filter((line: string) => line.trim() !== '');
      const parsedHours: { day: string, hours: string }[] = [];

      lines.forEach((line: string) => {
        const trimmedLine = line.trim();
        if (trimmedLine) {
          // Split by first space to separate day from time
          const spaceIndex = trimmedLine.indexOf(' ');
          if (spaceIndex > 0) {
            const day = trimmedLine.substring(0, spaceIndex);
            const hours = trimmedLine.substring(spaceIndex + 1);
            parsedHours.push({ day, hours });
          }
        }
      });

      return parsedHours;
    } catch (error) {
      console.error('Error parsing working hours:', error);
      return [];
    }
  }

  // Check if company has any working hours added
  hasWorkingHours(): boolean {
    const parsedHours = this.parseWorkingHours();
    return parsedHours.length > 0;
  }

  // Get all working days as a complete list (including closed days)
  getWorkingHoursList(): { day: string, hours: string }[] {
    if (!this.company) {
      return [];
    }

    const parsedHours = this.parseWorkingHours();
    
    // If no working hours exist at all, return empty array
    // This will trigger the "no hours" message in template
    if (parsedHours.length === 0) {
      return [];
    }
    
    // Define all days of the week in Serbian
    const allDays = [
      'Ponedeljak',
      'Utorak', 
      'Sreda',
      'Četvrtak',
      'Petak',
      'Subota',
      'Nedelja'
    ];

    const workingHoursList: { day: string, hours: string }[] = [];

    allDays.forEach(day => {
      const found = parsedHours.find(parsed => parsed.day === day);
      if (found) {
        workingHoursList.push(found);
      } else {
        // If some days are added but not this one, mark as closed
        workingHoursList.push({ day, hours: 'Zatvoreno' });
      }
    });

    return workingHoursList;
  }

  // TrackBy function for working hours list performance optimization
  trackByDay(index: number, item: { day: string, hours: string }): string {
    return item.day;
  }
}