import { Component, OnInit } from '@angular/core';
import { Category, CategoryService } from '../../../services/category.service';

@Component({
  selector: 'app-categorie',
  templateUrl: './categorie.component.html',
  styleUrls: ['./categorie.component.css']
})
export class CategorieComponent implements OnInit {
  categories: Category[] = [];
  
  // Pour la création
  newCategory: Category = {
    id: 0,
    name: '',
    description: '',
    image: ''
  };
  selectedFile: File | null = null;
  
  // Pour l'édition
  selectedCategory: Category = {
    id: 0,
    name: '',
    description: '',
    image: ''
  };
  updateFile: File | null = null;
  previewImage: string | null = null;
  
  // Messages
  successMessage = '';
  errorMessage = '';
  
  // État de chargement
  isLoading = false;

  constructor(private categoryService: CategoryService) { }

  ngOnInit(): void {
    this.loadCategories();
  }

  // Charger toutes les catégories
  loadCategories(): void {
    this.isLoading = true;
    this.categoryService.getAllCategories().subscribe({
      next: (data) => {
        this.categories = data;
        this.isLoading = false;
        this.errorMessage = '';
      },
      error: (error) => {
        this.errorMessage = 'Erreur lors du chargement des catégories: ' + error.message;
        this.isLoading = false;
      }
    });
  }

  // Gérer la sélection de fichier pour création
  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Vérifier le type de fichier
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        this.errorMessage = 'Veuillez sélectionner un fichier JPG, JPEG ou PNG';
        event.target.value = ''; // Réinitialiser l'input
        return;
      }
      
      // Vérifier la taille (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.errorMessage = 'Le fichier est trop grand (max 5MB)';
        event.target.value = '';
        return;
      }
      
      this.selectedFile = file;
      
      // Créer un aperçu local
      const reader = new FileReader();
      reader.onload = () => {
        this.newCategory.image = reader.result as string;
      };
      reader.readAsDataURL(file);
      this.errorMessage = '';
    }
  }

  // Gérer la sélection de fichier pour mise à jour
  onUpdateImage(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Vérifier le type de fichier
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        this.errorMessage = 'Veuillez sélectionner un fichier JPG, JPEG ou PNG';
        event.target.value = '';
        return;
      }
      
      // Vérifier la taille
      if (file.size > 5 * 1024 * 1024) {
        this.errorMessage = 'Le fichier est trop grand (max 5MB)';
        event.target.value = '';
        return;
      }
      
      this.updateFile = file;
      
      // Créer un aperçu pour la modal
      const reader = new FileReader();
      reader.onload = () => {
        this.previewImage = reader.result as string;
      };
      reader.readAsDataURL(file);
      this.errorMessage = '';
    }
  }

  // Créer une nouvelle catégorie
  createCategory(): void {
    if (!this.newCategory.name.trim()) {
      this.errorMessage = 'Le nom de la catégorie ne peut pas être vide';
      return;
    }

    this.isLoading = true;
    
    if (this.selectedFile) {
      // Créer avec image
      this.categoryService.createCategoryWithImage(this.newCategory, this.selectedFile).subscribe({
        next: (createdCategory) => {
          this.categories.push(createdCategory);
          this.resetForm();
          this.successMessage = 'Catégorie créée avec succès!';
          this.isLoading = false;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.errorMessage = 'Erreur lors de la création: ' + error.message;
          this.isLoading = false;
        }
      });
    } else {
      // Créer sans image
      this.categoryService.createCategory(this.newCategory).subscribe({
        next: (createdCategory) => {
          this.categories.push(createdCategory);
          this.resetForm();
          this.successMessage = 'Catégorie créée avec succès!';
          this.isLoading = false;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.errorMessage = 'Erreur lors de la création: ' + error.message;
          this.isLoading = false;
        }
      });
    }
  }

  // Sélectionner une catégorie pour édition
  selectCategory(category: Category): void {
    this.selectedCategory = { ...category };
    this.previewImage = null;
    this.updateFile = null;
    this.errorMessage = '';
  }

  // Mettre à jour l'image seulement
  updateImage(): void {
    if (!this.selectedCategory.id) {
      this.errorMessage = 'Veuillez sélectionner une catégorie';
      return;
    }

    if (!this.updateFile) {
      this.errorMessage = 'Veuillez sélectionner une image';
      return;
    }

    this.isLoading = true;
    this.categoryService.updateCategoryWithImage(
      this.selectedCategory.id, 
      this.selectedCategory, 
      this.updateFile
    ).subscribe({
      next: (updatedCategory) => {
        const index = this.categories.findIndex(c => c.id === updatedCategory.id);
        if (index !== -1) {
          this.categories[index] = updatedCategory;
        }
        this.previewImage = null;
        this.updateFile = null;
        this.successMessage = 'Image mise à jour avec succès!';
        this.isLoading = false;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error) => {
        this.errorMessage = 'Erreur lors de la mise à jour de l\'image: ' + error.message;
        this.isLoading = false;
      }
    });
  }

  // Mettre à jour la catégorie
  updateCategory(): void {
    if (!this.selectedCategory.id) {
      this.errorMessage = 'Veuillez sélectionner une catégorie';
      return;
    }

    if (!this.selectedCategory.name.trim()) {
      this.errorMessage = 'Le nom de la catégorie ne peut pas être vide';
      return;
    }

    this.isLoading = true;

    if (this.updateFile) {
      // Mettre à jour avec nouvelle image
      this.categoryService.updateCategoryWithImage(
        this.selectedCategory.id, 
        this.selectedCategory, 
        this.updateFile
      ).subscribe({
        next: (updatedCategory) => {
          const index = this.categories.findIndex(c => c.id === updatedCategory.id);
          if (index !== -1) {
            this.categories[index] = updatedCategory;
          }
          this.successMessage = 'Catégorie mise à jour avec succès!';
          this.isLoading = false;
          setTimeout(() => this.successMessage = '', 3000);
          // Fermer la modal
          document.getElementById('closeModal')?.click();
        },
        error: (error) => {
          this.errorMessage = 'Erreur lors de la mise à jour: ' + error.message;
          this.isLoading = false;
        }
      });
    } else {
      // Mettre à jour sans changer l'image
      this.categoryService.updateCategory(this.selectedCategory.id, this.selectedCategory).subscribe({
        next: (updatedCategory) => {
          const index = this.categories.findIndex(c => c.id === updatedCategory.id);
          if (index !== -1) {
            this.categories[index] = updatedCategory;
          }
          this.successMessage = 'Catégorie mise à jour avec succès!';
          this.isLoading = false;
          setTimeout(() => this.successMessage = '', 3000);
          // Fermer la modal
          document.getElementById('closeModal')?.click();
        },
        error: (error) => {
          this.errorMessage = 'Erreur lors de la mise à jour: ' + error.message;
          this.isLoading = false;
        }
      });
    }
  }

// Supprimer une catégorie - Version corrigée
deleteCategory(id: number): void {
  if (confirm('Êtes-vous sûr de vouloir supprimer cette catégorie?')) {
    this.isLoading = true;
    this.categoryService.deleteCategory(id).subscribe({
      next: () => {
        // Supprimer de la liste locale
        this.categories = this.categories.filter(c => c.id !== id);
        this.successMessage = 'Catégorie supprimée avec succès!';
        this.isLoading = false;
        
        // Rafraîchir la liste depuis le serveur pour être sûr
        this.loadCategories();
        
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error) => {
        console.error('Erreur détaillée:', error);
        this.errorMessage = 'Erreur lors de la suppression: ' + error.message;
        this.isLoading = false;
        
        // Afficher plus de détails pour le débogage
        if (error.status === 0) {
          this.errorMessage += ' - Impossible de se connecter au serveur';
        } else if (error.status === 404) {
          this.errorMessage += ' - La catégorie n\'existe pas';
        } else if (error.status === 500) {
          this.errorMessage += ' - Erreur serveur interne';
        }
      }
    });
  }
}

  // Réinitialiser le formulaire de création
   resetForm(): void {
    this.newCategory = {
      id: 0,
      name: '',
      description: '',
      image: ''
    };
    this.selectedFile = null;
    
    // Réinitialiser l'input file
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  // Obtenir l'URL complète de l'image avec gestion d'erreur
  getImageUrl(imageName: string): string {
    return this.categoryService.getImageUrl(imageName);
  }

  // Gérer les erreurs de chargement d'image
  onImageError(category: Category): void {
    console.warn(`Erreur de chargement de l'image pour la catégorie ${category.name}`);
    // Ne pas effacer l'image du modèle, juste ne pas l'afficher
    // Le service retournera une image par défaut
  }
}