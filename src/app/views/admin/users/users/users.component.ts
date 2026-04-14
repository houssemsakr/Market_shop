import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { UserService } from '../../../services/user.service';
import { ClientService } from '../../../services/client.service';
import { VendeurService } from '../../../services/vendeur.service';
import { TokenService } from '../../../services/token.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class UsersComponent implements OnInit {
  // Données
  clients: any[] = [];
  vendeurs: any[] = [];
  
  // Filtrage et pagination
  searchQuery: string = '';
  activeTab: string = 'clients'; // 'clients', 'vendeurs'
  
  // Messages
  successMessage: string = '';
  errorMessage: string = '';
  
  // État
  isLoading: boolean = false;
  isEditing: boolean = false;
  
  // Formulaire
  userForm!: FormGroup;
  
  // Fichiers sélectionnés
  selectedFiles: { [key: string]: File | null } = {
    'client': null,
    'vendeur': null
  };
  
  // Image preview
  previewImage: string | ArrayBuffer | null = null;
  
  // Utilisateur courant (pour édition)
  currentUser: any = null;
  currentUserType: string = '';

  constructor(
    private userService: UserService,
    private clientService: ClientService,
    private vendeurService: VendeurService,
    private tokenService: TokenService,
    private formBuilder: FormBuilder,
      private router: Router
  )  {
  // Vérifier si l'utilisateur est admin
  this.checkAdminAccess();
}
checkAdminAccess(): void {
  const userType = this.tokenService.extractUserType();
  if (!userType.includes('ADMIN') && !userType.includes('ROLE_ADMIN')) {
    this.router.navigate(['/unauthorized']);
  }
}

  ngOnInit(): void {
    this.initForm();
    this.loadAllData();
  }

  // =====================
  // INITIALISATION DU FORMULAIRE
  // =====================
initForm(): void {
  this.userForm = this.formBuilder.group({
    userType: ['CLIENT', [Validators.required]],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    userName: ['', [Validators.required, Validators.minLength(3)]],
    birthDate: [''],
    password: ['', [
      Validators.minLength(6),
      // Le mot de passe n'est requis que pour la création, pas pour la modification
      (control: AbstractControl) => {
        if (!this.isEditing && !control.value) {
          return { required: true };
        }
        return null;
      }
    ]],
    confirmPassword: [''],
    isEnabled: [true],
    companyName: [''],
    phone: ['', [Validators.pattern(/^[0-9]{10}$/)]],
    address: ['']
  }, { 
    validators: [
      this.passwordMatchValidator,
      this.companyNameValidator
    ] 
  });
}
companyNameValidator(control: AbstractControl): ValidationErrors | null {
  const userType = control.get('userType')?.value;
  const companyName = control.get('companyName')?.value;
  
  if (userType === 'VENDEUR' && (!companyName || companyName.trim().length === 0)) {
    return { companyNameRequired: true };
  }
  return null;
}

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');
    
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      return { passwordMismatch: true };
    }
    return null;
  }

  // =====================
  // CHARGEMENT DES DONNÉES
  // =====================
  loadAllData(): void {
    this.isLoading = true;
    
    // Charger en parallèle
    Promise.all([
      this.loadClients(),
      this.loadVendeurs()
    ]).then(() => {
      this.isLoading = false;
      this.showSuccess('Données chargées avec succès!');
    }).catch(error => {
      this.isLoading = false;
      this.showError('Erreur lors du chargement des données: ' + error.message);
    });
  }

  loadClients(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.clientService.getAllClients().subscribe({
        next: (data: any[]) => {
          this.clients = data;
          resolve();
        },
        error: (error) => {
          console.error('Erreur chargement clients:', error);
          reject(error);
        }
      });
    });
  }

  loadVendeurs(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.vendeurService.getAllVendeurs().subscribe({
        next: (data: any[]) => {
          this.vendeurs = data;
          resolve();
        },
        error: (error) => {
          console.error('Erreur chargement vendeurs:', error);
          reject(error);
        }
      });
    });
  }

  // =====================
  // GESTION DES ONGLETS
  // =====================
  switchTab(tab: string): void {
    this.activeTab = tab;
  }

  // =====================
  // GESTION DES FICHIERS
  // =====================
  onFileSelected(event: any, userType: string): void {
    const file = event.target.files[0];
    if (file) {
      // Vérifier la taille (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        this.showError('Le fichier est trop volumineux (max 5MB)');
        return;
      }

      // Vérifier le type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        this.showError('Format de fichier invalide. Utilisez JPG, JPEG ou PNG.');
        return;
      }

      this.selectedFiles[userType] = file;
      
      // Aperçu
      const reader = new FileReader();
      reader.onload = () => {
        this.previewImage = reader.result;
      };
      reader.readAsDataURL(file);
    }
  }

  onUserTypeChange(event: any): void {
    const userType = event.target.value;
    this.onUserTypeChangeProgrammatically(userType);
  }

  onUserTypeChangeProgrammatically(userType: string): void {
    const companyNameControl = this.userForm.get('companyName');
    
    if (userType === 'VENDEUR') {
      companyNameControl?.setValidators([Validators.required]);
    } else {
      companyNameControl?.clearValidators();
    }
    companyNameControl?.updateValueAndValidity();
    
    // Réinitialiser les fichiers
    this.selectedFiles = { 'client': null, 'vendeur': null };
    this.previewImage = null;
  }

  // =====================
  // CRÉATION D'UTILISATEUR
  // =====================
  saveUser(): void {
    if (this.userForm.invalid) {
      this.markFormGroupTouched(this.userForm);
      this.showError('Veuillez corriger les erreurs dans le formulaire');
      return;
    }

    if (!this.isEditing && this.userForm.hasError('passwordMismatch')) {
      this.showError('Les mots de passe ne correspondent pas');
      return;
    }

    this.isLoading = true;
    const userType = this.userForm.get('userType')?.value;

    if (this.isEditing) {
      this.updateCurrentUser();
    } else {
      this.createNewUser(userType);
    }
  }

  createNewUser(userType: string): void {
    const formValue = this.userForm.value;

    // Vérifier l'email
    this.userService.checkEmailExists(formValue.email).subscribe({
      next: (emailExists: boolean) => {
        if (emailExists) {
          this.showError('Cet email est déjà utilisé');
          this.isLoading = false;
          return;
        }

        // Vérifier le username
        this.userService.checkUsernameExists(formValue.userName).subscribe({
          next: (usernameExists: boolean) => {
            if (usernameExists) {
              this.showError('Ce nom d\'utilisateur est déjà pris');
              this.isLoading = false;
              return;
            }

            // Créer selon le type
            switch (userType) {
              case 'CLIENT':
                this.createClient(formValue);
                break;
              case 'VENDEUR':
                this.createVendeur(formValue);
                break;
              case 'ADMIN':
                this.createAdmin(formValue);
                break;
            }
          },
          error: (error) => this.handleError('Erreur vérification username:', error)
        });
      },
      error: (error) => this.handleError('Erreur vérification email:', error)
    });
  }

  createClient(formValue: any): void {
    const formData = new FormData();
    formData.append('fullName', formValue.fullName);
    formData.append('email', formValue.email);
    formData.append('userName', formValue.userName);
    formData.append('password', formValue.password);
    formData.append('birthDate', formValue.birthDate);
    
    if (this.selectedFiles['client']) {
      formData.append('image', this.selectedFiles['client']);
    }

    this.clientService.registerForm(formData).subscribe({
      next: (response: any) => {
        this.handleSuccess('Client créé avec succès!');
        this.resetForm();
        this.loadClients();
        this.activeTab = 'clients';
      },
      error: (error) => this.handleError('Erreur création client:', error)
    });
  }

  createVendeur(formValue: any): void {
    const formData = new FormData();
    formData.append('fullName', formValue.fullName);
    formData.append('email', formValue.email);
    formData.append('userName', formValue.userName);
    formData.append('password', formValue.password);
    formData.append('birthDate', formValue.birthDate);
    formData.append('campanyName', formValue.companyName);
    
    if (this.selectedFiles['vendeur']) {
      formData.append('image', this.selectedFiles['vendeur']);
    }

    this.vendeurService.registerForm(formData).subscribe({
      next: (response: any) => {
        this.handleSuccess('Vendeur créé avec succès!');
        this.resetForm();
        this.loadVendeurs();
        this.activeTab = 'vendeurs';
      },
      error: (error) => this.handleError('Erreur création vendeur:', error)
    });
  }

  createAdmin(formValue: any): void {
    const adminData = {
      fullName: formValue.fullName,
      email: formValue.email,
      userName: formValue.userName,
      password: formValue.password
    };

    this.userService.createAdmin(adminData).subscribe({
      next: (response: any) => {
        this.handleSuccess('Administrateur créé avec succès!');
        this.resetForm();
      },
      error: (error) => this.handleError('Erreur création admin:', error)
    });
  }

// =====================
// MISE À JOUR - CORRIGER
// =====================
// Dans users.component.ts - Corriger la méthode updateCurrentUser
updateCurrentUser(): void {
  const userType = this.userForm.get('userType')?.value;
  const formValue = this.userForm.value;

  if (userType === 'CLIENT') {
    const formData = new FormData();
    
    // Ajouter tous les champs
    formData.append('fullName', formValue.fullName || '');
    formData.append('email', formValue.email || '');
    formData.append('userName', formValue.userName || '');
    
    if (formValue.birthDate) {
      formData.append('birthDate', formValue.birthDate);
    }
    
    // Important: Utiliser 'isEnabled' au lieu de 'enabled'
    formData.append('isEnabled', formValue.isEnabled);
    
    if (formValue.phone) {
      formData.append('phone', formValue.phone);
    }
    
    if (formValue.address) {
      formData.append('address', formValue.address);
    }

    // Pour les fichiers, utiliser le bon nom de paramètre
    if (this.selectedFiles['client']) {
      formData.append('imageFile', this.selectedFiles['client']); // ← Notez 'imageFile'
    }

    this.isLoading = true;
    
    this.clientService.updateClient(this.currentUser.id, formData).subscribe({
      next: (response: any) => {
        // La réponse est du texte, pas besoin de parser
        console.log('Réponse serveur:', response);
        this.handleSuccess('Client mis à jour avec succès!');
        this.resetForm();
        this.loadClients();
        this.activeTab = 'clients';
      },
      error: (error) => this.handleError('Erreur mise à jour client:', error)
    });
  } else if (userType === 'VENDEUR') {
    const formData = new FormData();
    formData.append('fullName', formValue.fullName);
    formData.append('email', formValue.email);
    formData.append('userName', formValue.userName);
    
    if (formValue.birthDate) {
      formData.append('birthDate', formValue.birthDate);
    }
    
    formData.append('isEnabled', formValue.isEnabled);
    
    if (formValue.companyName) {
      formData.append('companyName', formValue.companyName);
    }

    if (this.selectedFiles['vendeur']) {
      formData.append('imageFile', this.selectedFiles['vendeur']);
    }

    this.isLoading = true;
    
    this.vendeurService.updateVendeur(this.currentUser.id, formData).subscribe({
      next: (response: any) => {
        this.handleSuccess('Vendeur mis à jour avec succès!');
        this.resetForm();
        this.loadVendeurs();
        this.activeTab = 'vendeurs';
      },
      error: (error) => this.handleError('Erreur mise à jour vendeur:', error)
    });
  }
}

  // =====================
  // ÉDITION
  // =====================
  editClient(client: any): void {
    this.prepareEditForm(client, 'CLIENT');
    this.userForm.patchValue({
      phone: client.phone || '',
      address: client.address || ''
    });
    this.previewImage = this.getClientImage(client);
  }

  editVendeur(vendeur: any): void {
    this.prepareEditForm(vendeur, 'VENDEUR');
    this.userForm.patchValue({
      companyName: vendeur.campanyName || vendeur.companyName || ''
    });
    this.previewImage = this.getVendeurImage(vendeur);
  }

  prepareEditForm(user: any, userType: string): void {
    this.isEditing = true;
    this.currentUser = user;
    this.currentUserType = userType;
    
    this.userForm.patchValue({
      userType: userType,
      fullName: user.fullName,
      email: user.email,
      userName: user.userName,
      birthDate: user.birthDate ? new Date(user.birthDate).toISOString().split('T')[0] : '',
      isEnabled: user.isEnabled !== undefined ? user.isEnabled : true,
      password: '',
      confirmPassword: ''
    });

    // Désactiver les champs de mot de passe pour l'édition
    this.userForm.get('password')?.clearValidators();
    this.userForm.get('confirmPassword')?.clearValidators();
    this.userForm.get('password')?.updateValueAndValidity();
    this.userForm.get('confirmPassword')?.updateValueAndValidity();
  }

  // =====================
  // SUPPRESSION
  // =====================
  deleteClient(client: any): void {
    if (!confirm(`Supprimer le client "${client.fullName}" ?`)) return;
    
    this.isLoading = true;
    this.clientService.deleteClient(client.id).subscribe({
      next: () => {
        this.handleSuccess('Client supprimé');
        this.loadClients();
      },
      error: (error) => this.handleError('Erreur suppression client:', error)
    });
  }

  deleteVendeur(vendeur: any): void {
    if (!confirm(`Supprimer le vendeur "${vendeur.fullName}" ?`)) return;
    
    this.isLoading = true;
    this.vendeurService.deleteVendeur(vendeur.id).subscribe({
      next: () => {
        this.handleSuccess('Vendeur supprimé');
        this.loadVendeurs();
      },
      error: (error) => this.handleError('Erreur suppression vendeur:', error)
    });
  }

  // =====================
  // RÉINITIALISATION
  // =====================
// =====================
// RÉINITIALISATION - AMÉLIORER
// =====================
resetForm(): void {
  this.userForm.reset({
    userType: 'CLIENT',
    fullName: '',
    email: '',
    userName: '',
    birthDate: '',
    password: '',
    confirmPassword: '',
    isEnabled: true,
    companyName: '',
    phone: '',
    address: ''
  });
  
  this.isEditing = false;
  this.currentUser = null;
  this.currentUserType = '';
  this.selectedFiles = { 'client': null, 'vendeur': null };
  this.previewImage = null;
  
  // Réinitialiser les validations
  this.userForm.get('password')?.setValidators([
    Validators.minLength(6),
    (control: AbstractControl) => {
      if (!this.isEditing && !control.value) {
        return { required: true };
      }
      return null;
    }
  ]);
  this.userForm.get('confirmPassword')?.setValidators([]);
  this.userForm.get('password')?.updateValueAndValidity();
  this.userForm.get('confirmPassword')?.updateValueAndValidity();
  
  // Reset l'aperçu d'image
  const fileInputs = document.querySelectorAll('input[type="file"]');
  fileInputs.forEach(input => (input as HTMLInputElement).value = '');
}

  // =====================
  // UTILITAIRES
  // =====================
  markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  // =====================
  // GESTION DES IMAGES
  // =====================
  getClientImage(client: any): string {
    return client.image || 'assets/default-user.png';
  }

  getVendeurImage(vendeur: any): string {
    return vendeur.image || 'assets/default-user.png';
  }

  hasClientImage(client: any): boolean {
    return !!client.image;
  }

  hasVendeurImage(vendeur: any): boolean {
    return !!vendeur.image;
  }

  onClientImageError(event: any, client: any): void {
    event.target.src = 'assets/default-user.png';
  }

  onVendeurImageError(event: any, vendeur: any): void {
    event.target.src = 'assets/default-user.png';
  }

  // =====================
  // GESTION DES MESSAGES
  // =====================
  handleSuccess(message: string): void {
    this.successMessage = message;
    this.errorMessage = '';
    this.isLoading = false;
    setTimeout(() => this.successMessage = '', 5000);
  }

  handleError(context: string, error: any): void {
    console.error(context, error);
    let errorMsg = context;
    
    if (error?.error?.message) {
      errorMsg += ` ${error.error.message}`;
    } else if (error?.message) {
      errorMsg += ` ${error.message}`;
    } else if (typeof error === 'string') {
      errorMsg += ` ${error}`;
    }
    
    this.errorMessage = errorMsg;
    this.successMessage = '';
    this.isLoading = false;
    setTimeout(() => this.errorMessage = '', 7000);
  }

  showSuccess(message: string): void {
    this.successMessage = message;
    setTimeout(() => this.successMessage = '', 3000);
  }

  showError(message: string): void {
    this.errorMessage = message;
    setTimeout(() => this.errorMessage = '', 5000);
  }
}