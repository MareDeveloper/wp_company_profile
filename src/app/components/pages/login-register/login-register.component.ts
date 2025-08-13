import { Component, OnInit } from '@angular/core';
import { AuthService } from 'src/app/auth.service';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-login-register',
  templateUrl: './login-register.component.html',
  styleUrls: ['./login-register.component.scss']
})
export class LoginRegisterComponent implements OnInit {

  username = ''
  email = ''
  password = ''
  rememberMe = false
  successMessage: string | null = null;
  errorMessage: string
  loading = false
  isIndividual = false

  constructor(private authService: AuthService, private router: Router, private toaser: ToastrService) { }

  ngOnInit(): void {
    this.monitorUserActivity();
  }

  onLogin(): void {
    this.loading = true

    if(!this.email || !this.password) {
      this.errorMessage = 'Morate uneti email i lozinku'
      this.loading = false
      return;
    }

    this.authService.login(this.email, this.password, this.rememberMe).subscribe({
      next: (response) => {
        this.loading = false;

        const storage = this.rememberMe ? localStorage : sessionStorage;
        storage.setItem('jwt_token', response.token);
        storage.setItem('lastActivity', Date.now().toString());

        this.toaser.success('Uspesno ste se prijavili.', 'Prijava');
        this.router.navigate(['/']);
      },
      error: (error) => {
        this.loading = false;
        if (error.error?.code === '[jwt_auth] incorrect_password') {
          this.errorMessage = 'Pogrešan email ili lozinka.';
        } else if (error.error?.code === '[jwt_auth] invalid_username') {
          this.errorMessage = 'Ne postoji korisnik sa tim emailom.';
        } else {
          this.errorMessage = 'Došlo je do greške. Pokušajte ponovo.';
        }

      }
    });
  }

  onRegister(): void {
  this.successMessage = null;
  this.loading = true;

  if (!this.username || !this.email || !this.password) {
    this.errorMessage = 'Sva polja su obavezna.';
    this.loading = false;
    return;
  }

  // Odredi tip profila na osnovu checkbox-a
  const isPhysical = this.isIndividual;

  this.authService.register(this.username, this.email, this.password, isPhysical).subscribe({
    next: (response) => {
      console.log('Registration successful', response);
      this.toaser.success('Uspešna registracija! Sada se možete prijaviti.', 'Registracija');
      this.loading = false;
      this.router.navigate(['/']);
    },
    error: (error) => {
      if (error.error && error.error.code === 'user_exists') {
        this.errorMessage = 'Korisnik sa upisanom email adresom već postoji!';
      } else {
        this.errorMessage = 'Neočekivana greška prilikom registracije.';
      }
      this.loading = false;
    }
  });
}

  monitorUserActivity() {
  const timeout = 30 * 60 * 1000; // 30 minuta

  const updateActivity = () => {
    const storage = localStorage.getItem('token') ? localStorage : sessionStorage;
    storage.setItem('lastActivity', Date.now().toString());
  };

  ['click', 'mousemove', 'keydown', 'scroll'].forEach(event => {
    window.addEventListener(event, updateActivity);
  });

  setInterval(() => {
    const storage = localStorage.getItem('token') ? localStorage : sessionStorage;
    const lastActivity = parseInt(storage.getItem('lastActivity') || '0', 10);
    if (Date.now() - lastActivity > timeout) {
      storage.removeItem('token');
      storage.removeItem('lastActivity');
      this.router.navigate(['/login-register']);
    }
  }, 60 * 1000); // Provera na svakih 1 minut
}
}
