import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from 'src/app/auth.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss'
})
export class ResetPasswordComponent {
  form!: FormGroup;
  login = '';
  key = '';
  successMessage = '';
  errorMessage = '';
  loading = false;

  constructor(private route: ActivatedRoute, private authService: AuthService, private fb: FormBuilder, private router: Router) {}

  ngOnInit() {
    this.login = this.route.snapshot.queryParamMap.get('login') || '';
    this.key = this.route.snapshot.queryParamMap.get('key') || '';

    this.form = this.fb.group({
      new_password: ['', [Validators.required, this.passwordComplexityValidator()]],
      confirm_password: ['', Validators.required]
    });
  }


  onSubmit() :void {
     if (this.form.invalid) return;
     const { new_password, confirm_password } = this.form.value;

     if (new_password !== confirm_password) {
      this.errorMessage = 'Lozinke se ne poklapaju.';
      return;
    }

    this.loading = true;
    this.authService.resetPassword(
      this.login,
      this.key,
      new_password
    ).subscribe({
      next: () => {
        this.successMessage = 'Lozinka je uspešno promenjena. Sada se možete prijaviti.';
        this.errorMessage = '';
        this.loading = false;
        this.router.navigate(['/login-register']);
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Greška pri resetovanju lozinke.';
        this.successMessage = '';
        this.loading = false;
      }
    });
  }

  passwordComplexityValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (!value) return null;

    const hasUpperCase = /[A-Z]/.test(value);
    const hasNumber = /\d/.test(value);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(value);
    const isLongEnough = value.length >= 8;

    const valid = hasUpperCase && hasNumber && hasSpecialChar && isLongEnough;

    return valid ? null : {
      passwordComplexity: {
        hasUpperCase,
        hasNumber,
        hasSpecialChar,
        isLongEnough
      }
    };
  };
}
}
