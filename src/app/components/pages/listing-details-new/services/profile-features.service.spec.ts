import { TestBed } from '@angular/core/testing';

import { ProfileFeaturesService } from './profile-features.service';

describe('ProfileFeaturesService', () => {
  let service: ProfileFeaturesService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProfileFeaturesService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();

  });
});