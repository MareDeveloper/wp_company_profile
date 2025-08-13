import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

export const createProfileGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toaster = inject(ToastrService);


  // authService.extractUserRole();
  // authService.extractUserRole()
  const token = authService.getToken();
  const canCreate = authService.canCreateProfile();
  

  if (!token) {
    toaster.error('Morate biti ulogovani da biste kreirali profil.', 'Upozorenje');
    router.navigate(['/login-register']);
    return false;
  }
  else if(!canCreate) {
    toaster.error('Samo pravna lica mogu kreirati profile.', 'Zabranjeno');
    router.navigate(['/']);
    return false;
  }
  else {
    return true;
  }
  
};
