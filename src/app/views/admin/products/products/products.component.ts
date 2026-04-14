import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProductsService, Product } from '../../../services/products.service';
import { TokenService } from '../../../services/token.service';
import { UserService } from '../../../services/user.service';
import { CategoryService } from '../../../services/category.service';
import { HttpHeaders } from '@angular/common/http';
import { RouterModule } from '@angular/router';
declare var $: any;

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit {

  products: any[] = [];
  categories: any[] = [];
  
  successMessage: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;
  
  itemForm!: FormGroup;
  selectedFile: File | null = null;
  previewImage: string | ArrayBuffer | null = null;
  
  updateForm!: FormGroup;
  selectedProduct: any = null;
  updateSelectedFile: File | null = null;
  
  usernameConnected = '';
  idVendeur!: number;
  userEmail: string = '';

  constructor(
    private productsService: ProductsService,
    private tokenService: TokenService,
    private userService: UserService,
    private formBuilder: FormBuilder,
    private categoryService: CategoryService
  ) {}

  ngOnInit(): void {
    this.initForms();
    this.loadCategories();
    this.loadProducts();
    
    // Extraire l'email du token
    this.userEmail = this.tokenService.extractUsername();
    console.log('Email extrait du token:', this.userEmail);
    
    // Charger l'utilisateur connecté
    if (this.userEmail) {
      this.loadConnectedUser();
    }
  }

  // =====================
  // INITIALISATION DES FORMULAIRES
  // =====================
  initForms(): void {
    this.itemForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      price: ['', [Validators.required, Validators.min(0.01)]],
      inStock: [true, Validators.required],
      categoryId: ['', Validators.required]
    });

    this.updateForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      desc: ['', [Validators.required, Validators.minLength(10)]],
      price: ['', [Validators.required, Validators.min(0.01)]],
      catId: ['', Validators.required]
    });
  }

  // =====================
  // CHARGER L'UTILISATEUR CONNECTÉ
  // =====================
  loadConnectedUser(): void {
    this.userService.getUserByEmail(this.userEmail).subscribe({
      next: (user: any) => {
        this.idVendeur = user.id;
        console.log('Vendeur chargé avec succès:', user);
      },
      error: err => {
        console.error('Erreur chargement utilisateur:', err);
        
        // Essayer avec le username si l'email échoue
        const username = this.userEmail.split('@')[0];
        this.userService.getUserByUsername(username).subscribe({
          next: (user: any) => {
            this.idVendeur = user.id;
            console.log('Vendeur chargé via username:', user);
          },
          error: err2 => {
            console.error('Erreur chargement via username:', err2);
            this.showError('Impossible de charger le profil. Vérifiez votre connexion.');
            
            // Valeur par défaut pour débogage
            this.idVendeur = 1; // À remplacer par un ID de test si nécessaire
          }
        });
      }
    });
  }

  // =====================
  // CHARGER LES CATÉGORIES
  // =====================
  loadCategories(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        console.log('Catégories chargées:', categories);
      },
      error: err => {
        console.error('Erreur chargement catégories:', err);
        this.showError('Erreur lors du chargement des catégories');
      }
    });
  }

  // =====================
  // CHARGER LES PRODUITS
  // =====================
  loadProducts(): void {
    this.isLoading = true;
    this.productsService.getAllProducts().subscribe({
      next: data => {
        this.products = data;
        this.isLoading = false;
      },
      error: err => {
        console.error('Erreur chargement produits:', err);
        this.isLoading = false;
        this.showError('Erreur lors du chargement des produits');
      }
    });
  }

  // =====================
  // GESTION DES FICHIERS
  // =====================
  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      
      // Créer un aperçu
      const reader = new FileReader();
      reader.onload = () => {
        this.previewImage = reader.result;
      };
      reader.readAsDataURL(file);
      
      // Mettre à jour le label
      const label = event.target.nextElementSibling;
      if (label) {
        label.innerText = file.name;
      }
    }
  }

  onUpdateFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.updateSelectedFile = file;
      
      const reader = new FileReader();
      reader.onload = () => {
        this.previewImage = reader.result;
      };
      reader.readAsDataURL(file);
      
      const label = event.target.nextElementSibling;
      if (label) {
        label.innerText = file.name;
      }
    }
  }

  // =====================
  // CRÉATION DE PRODUIT
  // =====================
  createItem(): void {
    if (!this.idVendeur) {
      this.showError('ID vendeur non disponible. Veuillez vous reconnecter.');
      return;
    }

    if (this.itemForm.invalid) {
      this.markFormGroupTouched(this.itemForm);
      return;
    }

    if (!this.selectedFile) {
      this.showError('Veuillez sélectionner une image pour le produit');
      return;
    }

    this.isLoading = true;
    const formData = new FormData();
    const formValue = this.itemForm.value;

    // Ajouter l'image
    formData.append('imageFile', this.selectedFile);

    // Ajouter les données du produit
    const productData = {
      name: formValue.name,
      description: formValue.description,
      price: formValue.price,
      inStock: formValue.inStock,
      image: ''
    };
    
    formData.append('products', new Blob([JSON.stringify(productData)], {
      type: 'application/json'
    }));

    this.productsService.addProductWithFormData(
      formValue.categoryId, 
      this.idVendeur, 
      formData
    ).subscribe({
      next: (newProduct) => {
        console.log('Produit créé avec succès:', newProduct);
        this.isLoading = false;
        this.showSuccess('Produit créé avec succès!');
        this.resetForm();
        this.loadProducts();
      },
      error: err => {
        console.error('Erreur création produit:', err);
        this.isLoading = false;
        this.showError('Erreur lors de la création du produit: ' + (err.error?.message || err.message));
      }
    });
  }

  // =====================
  // RÉINITIALISER LE FORMULAIRE
  // =====================
  resetForm(): void {
    this.itemForm.reset({
      name: '',
      description: '',
      price: '',
      inStock: true,
      categoryId: ''
    });
    this.selectedFile = null;
    this.previewImage = null;
    
    const fileInput = document.getElementById('image') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
      const label = fileInput.nextElementSibling as HTMLLabelElement;
      if (label) {
        label.innerText = 'Choisir une image';
      }
    }
  }

  // =====================
  // SUPPRIMER UN PRODUIT
  // =====================
  removeItem(productId: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) {
      this.isLoading = true;
      this.productsService.deleteProduct(productId).subscribe({
        next: () => {
          this.isLoading = false;
          this.showSuccess('Produit supprimé avec succès!');
          this.loadProducts();
        },
        error: err => {
          console.error('Erreur suppression produit:', err);
          this.isLoading = false;
          this.showError('Erreur lors de la suppression du produit');
        }
      });
    }
  }

  // =====================
  // OUVRIR MODAL DE MISE À JOUR
  // =====================
  openUpdateModal(product: any): void {
    this.selectedProduct = product;
    this.updateForm.patchValue({
      name: product.name,
      desc: product.description,
      price: product.price,
      catId: product.category?.id || ''
    });
    
    // Afficher la modal
    $('#updateItemModal').modal('show');
  }

  // =====================
  // METTRE À JOUR LE PRODUIT
  // =====================
updateItem(): void {
  // Validation du formulaire
  if (this.updateForm.invalid) {
    this.markFormGroupTouched(this.updateForm);
    this.showError('Veuillez corriger les erreurs dans le formulaire');
    return;
  }

  if (!this.selectedProduct) {
    this.showError('Aucun produit sélectionné pour la mise à jour');
    return;
  }

  if (!this.selectedProduct.id) {
    this.showError('ID du produit non disponible');
    return;
  }

  // Récupération des valeurs du formulaire
  const formValue = this.updateForm.value;

  // Validation des champs requis
  if (!formValue.name || !formValue.desc || !formValue.price || !formValue.catId) {
    this.showError('Tous les champs obligatoires doivent être remplis');
    return;
  }

  // Validation du prix
  if (isNaN(formValue.price) || formValue.price <= 0) {
    this.showError('Le prix doit être un nombre positif');
    return;
  }

  this.isLoading = true;

  // Création de l'objet produit mis à jour
  const updatedProduct = {
    id: this.selectedProduct.id,
    name: formValue.name.trim(),
    description: formValue.desc.trim(),
    price: parseFloat(formValue.price),
    inStock: this.selectedProduct.inStock !== undefined ? this.selectedProduct.inStock : true,
    image: this.selectedProduct.image || '',
    category: { 
      id: parseInt(formValue.catId),
      name: this.selectedProduct.category?.name || '',
      description: this.selectedProduct.category?.description || '',
      image: this.selectedProduct.category?.image || ''
    },
    vendeur: this.selectedProduct.vendeur || null
  } as Product;

  console.log('Envoi de la mise à jour:', {
    productId: this.selectedProduct.id,
    productData: updatedProduct
  });

  // Appel du service pour mettre à jour le produit
  this.productsService.updateProduct(this.selectedProduct.id, updatedProduct).subscribe({
    next: (updated) => {
      console.log('Produit mis à jour avec succès:', updated);
      this.isLoading = false;
      this.showSuccess('Produit mis à jour avec succès!');
      
      // Fermer la modal
      this.closeModal();
      
      // Recharger la liste des produits
      this.loadProducts();
      
      // Réinitialiser le formulaire
      this.updateForm.reset();
    },
    error: (err) => {
      console.error('Erreur détaillée lors de la mise à jour du produit:', err);
      
      let errorMessage = 'Erreur lors de la mise à jour du produit';
      
      if (err.status === 404) {
        errorMessage = 'Produit non trouvé. Il a peut-être été supprimé.';
      } else if (err.status === 400) {
        errorMessage = 'Données invalides. Veuillez vérifier les informations saisies.';
      } else if (err.status === 401 || err.status === 403) {
        errorMessage = 'Vous n\'êtes pas autorisé à modifier ce produit.';
      } else if (err.status === 500) {
        errorMessage = 'Erreur serveur. Veuillez réessayer plus tard.';
      } else if (err.error?.message) {
        errorMessage = `Erreur: ${err.error.message}`;
      } else if (err.message) {
        errorMessage = `Erreur: ${err.message}`;
      }
      
      this.isLoading = false;
      this.showError(errorMessage);
      
      // En cas d'erreur 404, recharger la liste
      if (err.status === 404) {
        this.loadProducts();
      }
    },
    complete: () => {
      console.log('Mise à jour terminée');
    }
  });
}

  // =====================
  // METTRE À JOUR L'IMAGE
  // =====================
  updateItemPhoto(): void {
    if (!this.updateSelectedFile || !this.selectedProduct) {
      this.showError('Veuillez sélectionner une nouvelle image');
      return;
    }

    this.isLoading = true;
    
    // Créer un FormData pour la mise à jour de l'image
    const formData = new FormData();
    formData.append('imageFile', this.updateSelectedFile);
    
    // Note: Cette méthode nécessite un endpoint backend spécifique
    // Pour l'instant, on va simplement faire une mise à jour complète
    const formValue = this.updateForm.value;
    const updatedProduct = {
      name: formValue.name || this.selectedProduct.name,
      description: formValue.desc || this.selectedProduct.description,
      price: formValue.price || this.selectedProduct.price,
      inStock: this.selectedProduct.inStock,
      image: '', // L'image sera générée par le backend
      category: { id: formValue.catId || this.selectedProduct.category?.id },
      vendeur: this.selectedProduct.vendeur
    };
    
    formData.append('products', new Blob([JSON.stringify(updatedProduct)], {
      type: 'application/json'
    }));

    // Utiliser la méthode existante (vous devrez peut-être créer une méthode spécifique)
    this.productsService.addProductWithFormData(
      updatedProduct.category.id,
      this.selectedProduct.vendeur.id,
      formData
    ).subscribe({
      next: (result) => {
        console.log('Image mise à jour:', result);
        this.isLoading = false;
        this.showSuccess('Image mise à jour avec succès!');
        this.updateSelectedFile = null;
        this.loadProducts();
      },
      error: err => {
        console.error('Erreur mise à jour image:', err);
        this.isLoading = false;
        this.showError('Erreur lors de la mise à jour de l\'image');
      }
    });
  }

  // =====================
  // FERMER LA MODAL
  // =====================
  closeModal(): void {
    $('#updateItemModal').modal('hide');
    this.selectedProduct = null;
    this.updateSelectedFile = null;
    this.updateForm.reset();
  }

  // =====================
  // UTILITAIRES
  // =====================
  getImageUrl(imageName: string): string {
    if (!imageName) {
      return 'assets/images/default-product.png';
    }
    
    if (imageName.startsWith('http')) {
      return imageName;
    }
    
    return `http://localhost:8080/images/${imageName}`;
  }

  onImageError(event: any, product: any): void {
    event.target.src = 'assets/images/default-product.png';
  }

  markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  showSuccess(message: string): void {
    this.successMessage = message;
    this.errorMessage = '';
    
    setTimeout(() => {
      this.successMessage = '';
    }, 5000);
  }

  showError(message: string): void {
    this.errorMessage = message;
    this.successMessage = '';
    
    setTimeout(() => {
      this.errorMessage = '';
    }, 5000);
  }
}