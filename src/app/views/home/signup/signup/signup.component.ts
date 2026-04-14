import { Component, ElementRef, ViewChild, Output, EventEmitter, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { UserService } from 'src/app/views/services/user.service';
import { Router } from '@angular/router';
declare var $: any;

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css']
})
export class SignupComponent implements OnInit {
  @ViewChild('signupModal') signupModal!: ElementRef;
  @Output() switchToLoginEvent = new EventEmitter<void>();
  
  signupForm: FormGroup;
  showPassword = false;
  showConfirmPassword = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  selectedImage: File | null = null;
  imagePreview: string | ArrayBuffer | null = null;
  
  // Options pour le champ isEnabled
  enabledOptions = [
    { value: 'true', label: 'Yes' },
    { value: 'false', label: 'No' }
  ];

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private router: Router
  ) {
    this.signupForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      userName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
      birthDate: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(21)]],
      confirmPassword: ['', Validators.required],
      isEnabled: ['true', [Validators.required]], // Par défaut "Yes"
      image: [null]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    $(document).ready(() => {
      $(this.signupModal.nativeElement).on('hidden.bs.modal', () => {
        this.resetForm();
      });
    });
  }

  // Getter pour maxBirthDate
  get maxBirthDate(): string {
    const today = new Date();
    const maxDate = new Date(today.getFullYear() - 13, today.getMonth(), today.getDate());
    return maxDate.toISOString().split('T')[0];
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedImage = file;
      
      // Create preview
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview = reader.result;
      };
      reader.readAsDataURL(file);
      
      this.signupForm.patchValue({
        image: file
      });
    }
  }

  removeImage(): void {
    this.selectedImage = null;
    this.imagePreview = null;
    this.signupForm.patchValue({
      image: null
    });
  }

  openModal(): void {
    $(this.signupModal.nativeElement).modal('show');
  }

  closeModal(): void {
    $(this.signupModal.nativeElement).modal('hide');
  }

  onSignup(): void {
    if (this.signupForm.invalid) {
      this.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Create FormData for multipart/form-data request
    const formData = new FormData();
    const formValue = this.signupForm.value;
    
    // Append form fields (as expected by backend)
    formData.append('fullName', formValue.fullName);
    formData.append('email', formValue.email);
    formData.append('userName', formValue.userName);
    formData.append('password', formValue.password);
    formData.append('birthDate', formValue.birthDate);
    formData.append('isEnabled', formValue.isEnabled === 'true' ? 'true' : 'false');
    
    // Append image if selected
    if (this.selectedImage) {
      formData.append('image', this.selectedImage);
    }

    // Use UserService for registration
    // Note: Votre backend attend l'endpoint /client/auth/register, pas /user/auth/register
    // Nous devons ajuster l'URL ou utiliser un service spécifique
    this.httpPost(formData).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.successMessage = 'Registration successful! You can now login.';
        
        // Reset form
        this.signupForm.reset({
          isEnabled: 'true' // Réinitialiser avec la valeur par défaut
        });
        this.selectedImage = null;
        this.imagePreview = null;
        
        // Switch to login after 2 seconds
        setTimeout(() => {
          this.switchToLogin();
        }, 2000);
      },
      error: (error) => {
        this.isLoading = false;
        
        if (error.status === 400) {
          this.errorMessage = error.error || 'Please check your information and try again.';
        } else if (error.status === 409) {
          this.errorMessage = 'This username or email is already registered.';
        } else if (error.status === 500) {
          this.errorMessage = 'Server error. Please try again later.';
        } else {
          this.errorMessage = 'Registration failed. Please try again.';
        }
        
        console.error('Registration error:', error);
      }
    });
  }

  // Méthode HTTP POST personnalisée car UserService n'a pas l'endpoint client
  private httpPost(formData: FormData) {
    return this.userService.http.post('http://localhost:8080/client/auth/register', formData, { 
      responseType: 'text' 
    });
  }

  switchToLogin(): void {
    this.closeModal();
    this.switchToLoginEvent.emit();
  }

  private markAllAsTouched(): void {
    Object.values(this.signupForm.controls).forEach(control => {
      control.markAsTouched();
    });
  }

  private resetForm(): void {
    this.signupForm.reset({
      isEnabled: 'true' // Réinitialiser avec la valeur par défaut
    });
    this.selectedImage = null;
    this.imagePreview = null;
    this.errorMessage = '';
    this.successMessage = '';
    this.showPassword = false;
    this.showConfirmPassword = false;
    this.isLoading = false;
  }

  // Getters pour le template
  get fullName() {
    return this.signupForm.get('fullName');
  }

  get email() {
    return this.signupForm.get('email');
  }

  get userName() {
    return this.signupForm.get('userName');
  }

  get birthDate() {
    return this.signupForm.get('birthDate');
  }

  get password() {
    return this.signupForm.get('password');
  }

  get confirmPassword() {
    return this.signupForm.get('confirmPassword');
  }

  get isEnabled() {
    return this.signupForm.get('isEnabled');
  }
}