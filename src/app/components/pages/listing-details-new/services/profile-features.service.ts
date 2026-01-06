import { Injectable } from '@angular/core';

export type ProfileType = 'basic_profile' | 'standard_profile' | 'premium_profile';

export interface ProfileFeatures {
  // Gallery Features
  hasGallery: boolean;
  maxGalleryPhotos: number;
  
  // Contact Features
  showFullAddress: boolean;
  showMap: boolean;
  showWorkingHours: boolean;
  showSocialMedia: boolean;
  
  // Business Features
  canSendCooperationRequests: boolean;
  canReceiveMessages: boolean;
  showCompanyDescription: boolean;
  showCompanyServices: boolean;
  
  // Display Features
  hasCompanyBanner: boolean;
  hasCustomColors: boolean;
  showStatistics: boolean;
  priorityListing: boolean;
  
  // SEO Features
  hasSEOOptimization: boolean;
  hasAnalytics: boolean;
  
  // Profile Info
  profileType: ProfileType;
  profileName: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProfileFeaturesService {

  constructor() { }

  /**
   * Get all features for a specific profile type
   */
  getProfileFeatures(profileType: ProfileType | string | null | undefined): ProfileFeatures {
    const type = this.normalizeProfileType(profileType);
    
    switch (type) {
      case 'basic_profile':
        return this.getBasicProfileFeatures();
      
      case 'standard_profile':
        return this.getStandardProfileFeatures();
      
      case 'premium_profile':
        return this.getPremiumProfileFeatures();
      
      default:
        return this.getBasicProfileFeatures();
    }
  }

  /**
   * BASIC PROFILE FEATURES
   * - Free tier with limited features
   */
  private getBasicProfileFeatures(): ProfileFeatures {
    return {
      // Gallery
      hasGallery: false,
      maxGalleryPhotos: 0,
      
      // Contact
      showFullAddress: true,
      showMap: true,
      showWorkingHours: true,
      showSocialMedia: false,
      
      // Business
      canSendCooperationRequests: true,
      canReceiveMessages: true,
      showCompanyDescription: true,
      showCompanyServices: true,
      
      // Display
      hasCompanyBanner: false,
      hasCustomColors: false,
      showStatistics: false,
      priorityListing: false,
      
      // SEO
      hasSEOOptimization: false,
      hasAnalytics: false,
      
      // Info
      profileType: 'basic_profile',
      profileName: 'Osnovni Profil'
    };
  }

  /**
   * STANDARD PROFILE FEATURES
   * - Mid-tier with enhanced features
   */
  private getStandardProfileFeatures(): ProfileFeatures {
    return {
      // Gallery
      hasGallery: true,
      maxGalleryPhotos: 5,
      
      // Contact
      showFullAddress: true,
      showMap: true,
      showWorkingHours: true,
      showSocialMedia: true,
      
      // Business
      canSendCooperationRequests: true,
      canReceiveMessages: true,
      showCompanyDescription: true,
      showCompanyServices: true,
      
      // Display
      hasCompanyBanner: true,
      hasCustomColors: false,
      showStatistics: true,
      priorityListing: false,
      
      // SEO
      hasSEOOptimization: true,
      hasAnalytics: false,
      
      // Info
      profileType: 'standard_profile',
      profileName: 'Standardni Profil'
    };
  }

  /**
   * PREMIUM PROFILE FEATURES
   * - Top-tier with all features
   */
  private getPremiumProfileFeatures(): ProfileFeatures {
    return {
      // Gallery
      hasGallery: true,
      maxGalleryPhotos: 15,
      
      // Contact
      showFullAddress: true,
      showMap: true,
      showWorkingHours: true,
      showSocialMedia: true,
      
      // Business
      canSendCooperationRequests: true,
      canReceiveMessages: true,
      showCompanyDescription: true,
      showCompanyServices: true,
      
      // Display
      hasCompanyBanner: true,
      hasCustomColors: true,
      showStatistics: true,
      priorityListing: true,
      
      // SEO
      hasSEOOptimization: true,
      hasAnalytics: true,
      
      // Info
      profileType: 'premium_profile',
      profileName: 'Premium Profil'
    };
  }

  /**
   * Check if profile has specific feature
   */
  hasFeature(profileType: ProfileType | string | null | undefined, featureName: keyof ProfileFeatures): boolean {
    const features = this.getProfileFeatures(profileType);
    const featureValue = features[featureName];
    
    if (typeof featureValue === 'boolean') {
      return featureValue;
    }
    
    if (typeof featureValue === 'number') {
      return featureValue > 0;
    }
    
    return false;
  }

  /**
   * Get feature value (number or boolean)
   */
  getFeatureValue(profileType: ProfileType | string | null | undefined, featureName: keyof ProfileFeatures): any {
    const features = this.getProfileFeatures(profileType);
    return features[featureName];
  }

  /**
   * Get upgrade suggestions based on current profile
   */
  getUpgradeSuggestions(currentProfileType: ProfileType | string | null | undefined): string[] {
    const type = this.normalizeProfileType(currentProfileType);
    
    switch (type) {
      case 'basic_profile':
        return [
          'Nadogradite na Standard za galeriju od 5 slika',
          'Pristup statistikama pregleda profila',
          'SEO optimizacija za bolje rangiranje',
          'Društvene mreže i dodatni kontakt kanali',
          'Prilagođen banner za vašu kompaniju'
        ];
      
      case 'standard_profile':
        return [
          'Nadogradite na Premium za galeriju od 15 slika',
          'Napredne analitike i statistike',
          'Prilagođene boje brenda',
          'Prioritet u listingima i rezultatima pretrage',
          'Detaljni izveštaji i insights'
        ];
      
      case 'premium_profile':
        return [
          'Već imate sve premium funkcije!',
          'Hvala vam na poverenju'
        ];
      
      default:
        return [];
    }
  }

  /**
   * Compare two profile types
   */
  compareProfiles(profileType1: ProfileType, profileType2: ProfileType): {
    differences: Array<{feature: string, profile1: any, profile2: any}>,
    betterProfile: ProfileType
  } {
    const features1 = this.getProfileFeatures(profileType1);
    const features2 = this.getProfileFeatures(profileType2);
    
    const differences: Array<{feature: string, profile1: any, profile2: any}> = [];
    
    for (const key in features1) {
      if (features1[key as keyof ProfileFeatures] !== features2[key as keyof ProfileFeatures]) {
        differences.push({
          feature: key,
          profile1: features1[key as keyof ProfileFeatures],
          profile2: features2[key as keyof ProfileFeatures]
        });
      }
    }
    
    const profileRank = {
      'basic_profile': 1,
      'standard_profile': 2,
      'premium_profile': 3
    };
    
    const betterProfile = profileRank[profileType1] > profileRank[profileType2] ? 
      profileType1 : profileType2;
    
    return { differences, betterProfile };
  }

  /**
   * Get profile type badge color
   */
  getProfileBadgeColor(profileType: ProfileType | string | null | undefined): string {
    const type = this.normalizeProfileType(profileType);
    
    switch (type) {
      case 'basic_profile':
        return '#6c757d'; // Gray
      case 'standard_profile':
        return '#28a745'; // Green
      case 'premium_profile':
        return '#ffc107'; // Gold
      default:
        return '#6c757d';
    }
  }

  /**
   * Get profile type icon
   */
  getProfileIcon(profileType: ProfileType | string | null | undefined): string {
    const type = this.normalizeProfileType(profileType);
    
    switch (type) {
      case 'basic_profile':
        return 'flaticon-user';
      case 'standard_profile':
        return 'flaticon-star';
      case 'premium_profile':
        return 'flaticon-crown';
      default:
        return 'flaticon-user';
    }
  }

  /**
   * Normalize profile type string
   */
  private normalizeProfileType(profileType: ProfileType | string | null | undefined): ProfileType {
    if (!profileType) return 'basic_profile';
    
    const normalized = profileType.toLowerCase().trim();
    
    if (normalized.includes('basic')) return 'basic_profile';
    if (normalized.includes('standard')) return 'standard_profile';
    if (normalized.includes('premium')) return 'premium_profile';
    
    return 'basic_profile';
  }

  /**
   * Check if upgrade is needed for feature
   */
  needsUpgradeForFeature(
    currentProfileType: ProfileType | string | null | undefined, 
    featureName: keyof ProfileFeatures
  ): { needsUpgrade: boolean, requiredProfile?: ProfileType } {
    if (this.hasFeature(currentProfileType, featureName)) {
      return { needsUpgrade: false };
    }
    
    // Check which profile has this feature
    if (this.hasFeature('standard_profile', featureName)) {
      return { needsUpgrade: true, requiredProfile: 'standard_profile' };
    }
    
    if (this.hasFeature('premium_profile', featureName)) {
      return { needsUpgrade: true, requiredProfile: 'premium_profile' };
    }
    
    return { needsUpgrade: false };
  }
}
