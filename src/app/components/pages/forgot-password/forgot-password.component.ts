import { Component } from '@angular/core';
import { AuthService } from 'src/app/auth.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss'
})
export class ForgotPasswordComponent {

  email = '';
  message = '';
  errMessage = '';

  constructor(private authService: AuthService) { }

onSubmit() {
  this.authService.forgotPassword(this.email)
    .subscribe({
      next: () => this.message = 'Email sa reset linkom je poslat.',
      error: error => this.errMessage = 'Nije moguce poslati email.'
    });
}

}
