import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TokenService } from 'src/app/views/services/token.service';
import { UserService } from 'src/app/views/services/user.service';

@Component({
  selector: 'app-auth-client-layout',
  templateUrl: './auth-client-layout.component.html',
  styleUrls: ['./auth-client-layout.component.css']
})

  

export class AuthClientLayoutComponent implements OnInit {

  loginFormGroup!: FormGroup;
  loading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private router: Router,
    private tokenService: TokenService
  ) {}

  ngOnInit(): void {
    this.loginFormGroup = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit(): void {
    if (this.loginFormGroup.invalid) {
      this.loginFormGroup.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.userService.login(this.loginFormGroup.value).subscribe({
      next: (response) => {
        this.tokenService.storeToken(response.jwt);
        this.loading = false;
        this.router.navigate(['/vendor/']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage =
          err.status === 401
            ? 'Email ou mot de passe incorrect'
            : 'Erreur de connexion';
      }
    });
  }

  get email() {
    return this.loginFormGroup.get('email');
  }

  get password() {
    return this.loginFormGroup.get('password');
  }
}

