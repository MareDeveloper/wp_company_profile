import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProfileService } from 'src/app/profile.service';

@Component({
  selector: 'app-profile-complete',
  templateUrl: './profile-complete.component.html',
  styleUrl: './profile-complete.component.scss'
})
export class ProfileCompleteComponent implements OnInit {

  isLoading = true;
  message = '';

  constructor(private router: Router, private toastr: ToastrService, private profile: ProfileService) {}

  async ngOnInit() {
    const savedData = sessionStorage.getItem('pending_profile');
    if (!savedData) {
      this.message = 'Podaci o profilu nisu pronađeni.';
      this.isLoading = false;
      // this.toastr.error('Nema dostupnih podataka za kreiranje profila.');
      return;
    }

    const data = JSON.parse(savedData);

    try {
      // await firstValueFrom(this.profile.createProfileBasic(data));
      this.toastr.success('Profil je uspešno kreiran!');
      sessionStorage.removeItem('pending_profile');
      this.isLoading = false;

      setTimeout(() => {
        this.router.navigate(['/listing-details']);
      }, 3000)
    } catch (err: any) {
      console.error('Greška pri kreiranju profila:', err);
      this.message = 'Došlo je do greške. Molimo pokušajte ponovo.';
      this.isLoading = false;
    }
  }

}
