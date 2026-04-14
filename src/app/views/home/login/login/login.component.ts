import { Component, ElementRef, ViewChild, Output, EventEmitter, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UserService } from 'src/app/views/services/user.service';
import { TokenService } from 'src/app/views/services/token.service';
import { Router } from '@angular/router';
declare var $: any;

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  @ViewChild('loginModal') loginModal!: ElementRef;
  @Output() switchToSignupEvent = new EventEmitter<void>();
  @Output() loginSuccess = new EventEmitter<void>();
  
  loginForm: FormGroup;
  showPassword = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private router: Router,
    private tokenService: TokenService
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(4)]]
    });
  }

  ngOnInit(): void {
    // Initialisation
    $(document).ready(() => {
      // Initialiser le modal Bootstrap
      $(this.loginModal.nativeElement).on('hidden.bs.modal', () => {
        this.resetForm();
      });
    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  openModal(): void {
    $(this.loginModal.nativeElement).modal('show');
  }

  closeModal(): void {
    $(this.loginModal.nativeElement).modal('hide');
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      this.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const loginData = this.loginForm.value;

    // Si votre API attend "email" au lieu de "username"
    const apiData = {
      email: loginData.username,
      password: loginData.password
    };

    this.userService.login(apiData).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.successMessage = 'Login successful!';
        
        // Stockage du token
        if (response.jwt || response.token) {
          const token = response.jwt || response.token;
          this.tokenService.storeToken(token);
          
          // Stocker les informations utilisateur
          if (response.user) {
            localStorage.setItem('user', JSON.stringify(response.user));
          }
          
          // Émettre l'événement de succès
          this.loginSuccess.emit();
          
          // Fermer le modal et rediriger
          setTimeout(() => {
            this.closeModal();
            this.router.navigate(['/home']);
          }, 1000);
        } else {
          this.errorMessage = 'No token received from server';
        }
      },
      error: (error) => {
        this.isLoading = false;
        if (error.status === 401) {
          this.errorMessage = 'Invalid username or password';
        } else if (error.error?.message) {
          this.errorMessage = error.error.message;
        } else {
          this.errorMessage = 'An error occurred. Please try again.';
        }
      }
    });
  }

  switchToSignup(): void {
    this.closeModal();
    this.switchToSignupEvent.emit();
  }

  private markAllAsTouched(): void {
    Object.values(this.loginForm.controls).forEach(control => {
      control.markAsTouched();
    });
  }

  private resetForm(): void {
    this.loginForm.reset();
    this.errorMessage = '';
    this.successMessage = '';
    this.showPassword = false;
    this.isLoading = false;
  }

  // Getters pour le template
  get username() {
    return this.loginForm.get('username');
  }

  get password() {
    return this.loginForm.get('password');
  }
}