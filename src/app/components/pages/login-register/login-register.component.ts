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
  pib: number
  successMessage: string | null = null;
  loading = false

  constructor(private authService: AuthService, private router: Router, private toaser: ToastrService) { }

  ngOnInit(): void {
  }

  onLogin(): void {
    this.loading = true

    if(!this.email || !this.password) {
      this.toaser.error('Morate uneti email i password.')
      this.loading = false
      return;
    }

    this.authService.login(this.email, this.password).subscribe({
      next: (response) => {
        this.loading = false
        console.log('Loggin successful ', response)
        this.toaser.success('Uspesno ste se prijavili.', 'Prijava')
        this.router.navigate(['/'])
      },
      error: (error) => {
        console.error('Login failed ', error)
        this.toaser.error('Doslo je do greske prilikom pristupanja aplikaciji. Pokusajte ponovo', 'Greska')
        this.loading = false
      }
    });
  }

  onRegister(): void {
    this.successMessage = null
    this.loading = true

    if(!this.username || !this.email || !this.password || !this.pib) {
      this.toaser.error('Sva polja su obavezna.')
      this.loading = false
      return;
    }

    this.authService.register(this.username, this.email, this.password, this.pib).subscribe({
      next: (response) => {
        console.log('Registration successful ', response)
        this.toaser.success('Uspesna registracija! Sada se mozete prijaviti.', 'Registracija')
        this.loading = true
        this.router.navigate(['/'])
      },
      error: (error) => {
        console.error('Registracija neuspesna: ', error)
        this.toaser.error('Neocekivana greska prilikom registracije', 'Greska')
        this.loading = false
      }
    })
  }
}
