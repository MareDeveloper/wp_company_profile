# Profile Features Service - Dokumentacija

## Svrha

`ProfileFeaturesService` je centralizovan servis za upravljanje funkcionalnostima različitih tipova profila (Basic, Standard, Premium). Omogućava laku kontrolu šta svaki tip profila može da ima i prikaže.

## Struktura Profile Tipova

### Basic Profile (Osnovni)
- **Galerija**: ❌ Nema pristup
- **Adresa i Mapa**: ✅ Ima pristup
- **Radno vreme**: ✅ Prikazuje se
- **Društvene mreže**: ❌ Nema
- **Banner**: ❌ Nema
- **Statistike**: ❌ Nema
- **SEO**: ❌ Nema

### Standard Profile
- **Galerija**: ✅ Do 5 slika
- **Adresa i Mapa**: ✅ Ima pristup
- **Radno vreme**: ✅ Prikazuje se
- **Društvene mreže**: ✅ Ima
- **Banner**: ✅ Ima
- **Statistike**: ✅ Osnovne
- **SEO**: ✅ Osnovna optimizacija

### Premium Profile
- **Galerija**: ✅ Do 15 slika
- **Adresa i Mapa**: ✅ Ima pristup
- **Radno vreme**: ✅ Prikazuje se
- **Društvene mreže**: ✅ Ima
- **Banner**: ✅ Ima + Custom boje
- **Statistike**: ✅ Napredne analitike
- **SEO**: ✅ Napredna optimizacija
- **Prioritet**: ✅ U listingima

## Korišćenje u TypeScript Komponenti

### 1. Import i Inicijalizacija

```typescript
import { ProfileFeaturesService, ProfileFeatures, ProfileType } from '../services/profile-features.service';

export class YourComponent implements OnInit {
  profileFeatures: ProfileFeatures | null = null;
  profileType: ProfileType | null = null;

  constructor(private profileFeaturesService: ProfileFeaturesService) {}

  ngOnInit(): void {
    // Učitaj features na osnovu profile_type iz ACF
    const profileType = this.company.acf?.profile_type || 'basic_profile';
    this.profileFeatures = this.profileFeaturesService.getProfileFeatures(profileType);
  }
}
```

### 2. Provera Pojedinačnih Features

```typescript
// Proveri da li profil ima feature
hasGallery(): boolean {
  return this.profileFeaturesService.hasFeature(this.profileType, 'hasGallery');
}

// Dobij vrednost feature-a
getMaxPhotos(): number {
  return this.profileFeaturesService.getFeatureValue(this.profileType, 'maxGalleryPhotos');
}
```

### 3. Helper Metode

```typescript
// Dobij upgrade sugestije
getSuggestions(): string[] {
  return this.profileFeaturesService.getUpgradeSuggestions(this.profileType);
}

// Proveri da li je potreban upgrade
checkUpgrade(): void {
  const result = this.profileFeaturesService.needsUpgradeForFeature(
    this.profileType, 
    'hasGallery'
  );
  
  if (result.needsUpgrade) {
    console.log(`Potreban je upgrade na: ${result.requiredProfile}`);
  }
}

// Dobij badge boju
getBadgeColor(): string {
  return this.profileFeaturesService.getProfileBadgeColor(this.profileType);
}
```

## Korišćenje u HTML Template-u

### 1. Kondicionalno Prikazivanje Komponenti

```html
<!-- Gallery - samo ako profil ima pristup -->
<app-gallery-display 
  *ngIf="hasFeature('hasGallery')"
  [company]="company"
  [maxPhotos]="getFeatureValue('maxGalleryPhotos')">
</app-gallery-display>

<!-- Upgrade notice ako nema pristup -->
<div class="upgrade-notice" *ngIf="!hasFeature('hasGallery')">
  <p>Galerija nije dostupna za Basic profil.</p>
  <button>Nadogradi na Standard</button>
</div>
```

### 2. Društvene Mreže

```html
<!-- Prikaži samo ako profil ima pristup -->
<div class="social-media" *ngIf="hasFeature('showSocialMedia')">
  <a [href]="company.acf?.facebook"><i class="fab fa-facebook"></i></a>
  <a [href]="company.acf?.twitter"><i class="fab fa-twitter"></i></a>
  <a [href]="company.acf?.instagram"><i class="fab fa-instagram"></i></a>
</div>
```

### 3. Profile Badge

```html
<div class="profile-badge" 
     [style.background-color]="getProfileBadgeColor()">
  <i [class]="getProfileIcon()"></i>
  <span>{{ profileFeatures?.profileName }}</span>
</div>
```

### 4. Upgrade Suggestions

```html
<div class="upgrade-section" *ngIf="profileType !== 'premium_profile'">
  <h3>Nadogradite svoj profil</h3>
  <ul class="suggestions-list">
    <li *ngFor="let suggestion of getUpgradeSuggestions()">
      <i class="fas fa-check"></i> {{ suggestion }}
    </li>
  </ul>
  <button class="upgrade-btn">Nadogradi Profil</button>
</div>
```

### 5. Kompletan Primer - Company Info

```html
<div class="company-info-widget">
  <!-- Basic Info - svi profili -->
  <div class="basic-info">
    <h2>{{ company.acf?.company_name }}</h2>
    <p>{{ company.acf?.company_about }}</p>
  </div>
  
  <!-- Working Hours - svi profili -->
  <div class="working-hours" *ngIf="hasFeature('showWorkingHours')">
    <h3>Radno vreme</h3>
    <p>{{ company.acf?.working_hours }}</p>
  </div>
  
  <!-- Full Address & Map - svi profili -->
  <div class="address-section" *ngIf="hasFeature('showFullAddress')">
    <p>{{ company.acf?.company_address }}</p>
    <div class="map" *ngIf="hasFeature('showMap')">
      <!-- Google Maps -->
    </div>
  </div>
  
  <!-- Social Media - samo Standard i Premium -->
  <div class="social-media" *ngIf="hasFeature('showSocialMedia')">
    <a [href]="company.acf?.facebook"><i class="fab fa-facebook"></i></a>
    <a [href]="company.acf?.twitter"><i class="fab fa-twitter"></i></a>
  </div>
  
  <!-- Custom Banner - samo Standard i Premium -->
  <div class="custom-banner" 
       *ngIf="hasFeature('hasCompanyBanner')"
       [style.background-image]="'url(' + company.acf?.banner_image + ')'">
  </div>
  
  <!-- Statistics - samo Standard i Premium -->
  <div class="statistics" *ngIf="hasFeature('showStatistics')">
    <div class="stat-item">
      <span class="label">Pregledi:</span>
      <span class="value">{{ company.meta?.view_count }}</span>
    </div>
  </div>
  
  <!-- Analytics - samo Premium -->
  <div class="analytics" *ngIf="hasFeature('hasAnalytics')">
    <button>Detaljni Izveštaji</button>
  </div>
</div>
```

## Backend Integracija

### ACF Polje

Potrebno je da `profile_type` bude dostupno u ACF response-u:

```php
// U functions.php ili REST API endpoint-u
'profile_type' => get_post_meta($post_id, 'profile_type', true),
```

### Očekivane Vrednosti

```typescript
'basic_profile'    // Osnovni profil
'standard_profile' // Standardni profil  
'premium_profile'  // Premium profil
```

## Proširivanje

### Dodavanje Novog Feature-a

1. Dodaj property u `ProfileFeatures` interface:

```typescript
export interface ProfileFeatures {
  // ... postojeći features
  hasVideoGallery: boolean; // Novi feature
}
```

2. Dodaj vrednosti u svaki profil:

```typescript
private getBasicProfileFeatures(): ProfileFeatures {
  return {
    // ... postojeći
    hasVideoGallery: false
  };
}

private getStandardProfileFeatures(): ProfileFeatures {
  return {
    // ... postojeći
    hasVideoGallery: true
  };
}
```

3. Koristi u template-u:

```html
<div class="video-gallery" *ngIf="hasFeature('hasVideoGallery')">
  <!-- Video content -->
</div>
```

## Best Practices

1. **Uvek koristi servis** za provere features, ne hardkoduj uslove
2. **Sva logika u servisu** - template samo prikazuje
3. **Konzistentna imena** - `has`, `show`, `can` prefiksi
4. **Upgrade prompts** - uvek ponudi upgrade kada feature nije dostupan
5. **Testiranje** - testiraj sve profile tipove

## Primer Celokupne Integracije

```typescript
// Component
export class ListingDetailsComponent implements OnInit {
  company: any;
  profileFeatures: ProfileFeatures;
  
  constructor(
    private profileService: ProfileFeaturesService
  ) {}
  
  ngOnInit() {
    // Load company data
    this.loadCompany().then(() => {
      // Load features based on profile type
      const type = this.company.acf?.profile_type;
      this.profileFeatures = this.profileService.getProfileFeatures(type);
    });
  }
  
  hasFeature(name: keyof ProfileFeatures): boolean {
    return this.profileFeatures ? 
      this.profileService.hasFeature(this.company.acf?.profile_type, name) : 
      false;
  }
}
```

```html
<!-- Template -->
<div class="company-profile">
  <!-- Uvek prikaži -->
  <div class="basic-info">
    <h1>{{ company.acf?.company_name }}</h1>
  </div>
  
  <!-- Kondicionalno -->
  <app-gallery *ngIf="hasFeature('hasGallery')"></app-gallery>
  
  <div class="upgrade-cta" *ngIf="!hasFeature('hasGallery')">
    <p>Galerija dostupna od Standard profila</p>
  </div>
</div>
```

## Zaključak

Ovaj servis omogućava:
- ✅ Centralnu kontrolu features
- ✅ Lako održavanje
- ✅ Konzistentnost kroz aplikaciju
- ✅ Jednostavno proširivanje
- ✅ Type-safe proveree
