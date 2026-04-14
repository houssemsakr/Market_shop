import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

export interface Category {
  id: number;
  name: string;
  description: string;
  image: string;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private apiUrl = 'http://localhost:8080/categories';
  private imageBaseUrl = 'http://localhost:8080/images/';
  
  // Observable pour les catégories
  private categoriesSubject = new BehaviorSubject<Category[]>([]);
  categories$ = this.categoriesSubject.asObservable();

  constructor(private http: HttpClient) { 
    // Charger initialement les catégories
    this.getAllCategories().subscribe();
  }

  // Méthode utilitaire pour créer les headers
  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
  }

  // CREATE - Créer une nouvelle catégorie (sans image)
  createCategory(category: Category): Observable<Category> {
    const headers = this.getHeaders();
    
    return this.http.post<Category>(`${this.apiUrl}/add`, category, { headers })
      .pipe(
        tap(newCategory => {
          // Ajouter la nouvelle catégorie à la liste
          const currentCategories = this.categoriesSubject.value;
          this.categoriesSubject.next([...currentCategories, newCategory]);
        }),
        catchError(this.handleError)
      );
  }

  // CREATE - Créer une nouvelle catégorie avec image
  createCategoryWithImage(category: Category, imageFile: File): Observable<Category> {
    const formData = new FormData();
    
    // Ajouter les données de la catégorie
    const categoryData = {
      name: category.name,
      description: category.description || ''
    };
    formData.append('category', new Blob([JSON.stringify(categoryData)], { 
      type: 'application/json' 
    }));
    
    // Ajouter le fichier image s'il existe
    if (imageFile) {
      formData.append('image', imageFile, imageFile.name);
    }

    return this.http.post<Category>(`${this.apiUrl}/add-with-image`, formData)
      .pipe(
        tap(newCategory => {
          // Ajouter la nouvelle catégorie à la liste
          const currentCategories = this.categoriesSubject.value;
          this.categoriesSubject.next([...currentCategories, newCategory]);
        }),
        catchError(this.handleError)
      );
  }

  // READ - Obtenir toutes les catégories
  getAllCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.apiUrl}/categoryList`)
      .pipe(
        tap(categories => {
          // Mettre à jour le BehaviorSubject
          this.categoriesSubject.next(categories);
        }),
        catchError(this.handleError)
      );
  }

  // READ - Obtenir une catégorie par ID
  getCategoryById(id: number): Observable<Category> {
    return this.http.get<Category>(`${this.apiUrl}/${id}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  // UPDATE - Mettre à jour une catégorie (sans image)
  updateCategory(id: number, category: Category): Observable<Category> {
    const headers = this.getHeaders();
    
    return this.http.put<Category>(`${this.apiUrl}/update/${id}`, category, { headers })
      .pipe(
        tap(updatedCategory => {
          // Mettre à jour la catégorie dans la liste
          const currentCategories = this.categoriesSubject.value;
          const index = currentCategories.findIndex(c => c.id === updatedCategory.id);
          if (index !== -1) {
            currentCategories[index] = updatedCategory;
            this.categoriesSubject.next([...currentCategories]);
          }
        }),
        catchError(this.handleError)
      );
  }

  // UPDATE - Mettre à jour une catégorie avec image
  updateCategoryWithImage(id: number, category: Category, imageFile: File | null): Observable<Category> {
    const formData = new FormData();
    
    // Ajouter les données de la catégorie
    const categoryData = {
      name: category.name,
      description: category.description || '',
      image: category.image || ''
    };
    formData.append('category', new Blob([JSON.stringify(categoryData)], { 
      type: 'application/json' 
    }));
    
    // Ajouter le fichier image s'il existe
    if (imageFile) {
      formData.append('image', imageFile, imageFile.name);
    }

    return this.http.put<Category>(`${this.apiUrl}/update-with-image/${id}`, formData)
      .pipe(
        tap(updatedCategory => {
          // Mettre à jour la catégorie dans la liste
          const currentCategories = this.categoriesSubject.value;
          const index = currentCategories.findIndex(c => c.id === updatedCategory.id);
          if (index !== -1) {
            currentCategories[index] = updatedCategory;
            this.categoriesSubject.next([...currentCategories]);
          }
        }),
        catchError(this.handleError)
      );
  }

  // UPDATE - Mettre à jour seulement l'image
  updateCategoryImage(id: number, imageFile: File, categoryData: Partial<Category>): Observable<Category> {
    const formData = new FormData();
    
    formData.append('category', new Blob([JSON.stringify({
      name: categoryData.name || '',
      description: categoryData.description || '',
      image: categoryData.image || ''
    })], { type: 'application/json' }));
    
    formData.append('image', imageFile, imageFile.name);

    return this.http.put<Category>(`${this.apiUrl}/update-with-image/${id}`, formData)
      .pipe(
        tap(updatedCategory => {
          // Mettre à jour la catégorie dans la liste
          const currentCategories = this.categoriesSubject.value;
          const index = currentCategories.findIndex(c => c.id === updatedCategory.id);
          if (index !== -1) {
            currentCategories[index] = updatedCategory;
            this.categoriesSubject.next([...currentCategories]);
          }
        }),
        catchError(this.handleError)
      );
  }

  // DELETE - Supprimer une catégorie
// Dans votre CategoryService Angular
// Dans votre CategoryService Angular
deleteCategory(id: number): Observable<void> {
  // Récupérer le token si vous utilisez JWT
  const token = localStorage.getItem('token');
  
  const headers = new HttpHeaders({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  });

  return this.http.delete<void>(`${this.apiUrl}/delete/${id}`, { headers })
    .pipe(
      tap(() => {
        const currentCategories = this.categoriesSubject.value;
        const updatedCategories = currentCategories.filter(c => c.id !== id);
        this.categoriesSubject.next(updatedCategories);
      }),
      catchError(this.handleError)
    );
}

  // Obtenir l'URL complète de l'image
  getImageUrl(imageName: string | null | undefined): string {
    if (!imageName || imageName.trim() === '') {
      return 'assets/images/default-category.jpg'; // Image par défaut
    }
    
    // Vérifier si c'est déjà une URL complète
    if (imageName.startsWith('http://') || imageName.startsWith('https://') || imageName.startsWith('data:')) {
      return imageName;
    }
    
    // Construire l'URL complète
    return `${this.imageBaseUrl}${imageName}`;
  }

  // Vérifier si l'URL d'image est valide
  isImageUrlValid(imageName: string): boolean {
    if (!imageName) return false;
    
    // Les extensions d'image acceptées
    const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const lowerCaseName = imageName.toLowerCase();
    
    return validExtensions.some(ext => lowerCaseName.endsWith(ext));
  }

  // Télécharger une image depuis une URL
  downloadImage(imageName: string): Observable<Blob> {
    const imageUrl = this.getImageUrl(imageName);
    return this.http.get(imageUrl, { responseType: 'blob' })
      .pipe(catchError(this.handleError));
  }

  // Gestion des erreurs améliorée
  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Une erreur inattendue est survenue';
    let errorDetails = '';
    
    console.error('Erreur API:', error);
    
    if (error.error instanceof ErrorEvent) {
      // Erreur côté client
      errorMessage = `Erreur client: ${error.error.message}`;
    } else {
      // Erreur côté serveur
      errorDetails = error.error?.message || error.message;
      
      switch (error.status) {
        case 0:
          errorMessage = 'Impossible de se connecter au serveur. Vérifiez votre connexion internet.';
          break;
        case 400:
          errorMessage = 'Données invalides envoyées au serveur';
          break;
        case 401:
          errorMessage = 'Non autorisé. Veuillez vous connecter.';
          break;
        case 403:
          errorMessage = 'Accès interdit';
          break;
        case 404:
          errorMessage = 'Ressource non trouvée';
          break;
        case 409:
          errorMessage = 'Conflit: la catégorie existe déjà';
          break;
        case 413:
          errorMessage = 'Fichier trop volumineux. Taille maximale: 10MB';
          break;
        case 415:
          errorMessage = 'Type de fichier non supporté';
          break;
        case 422:
          errorMessage = 'Données non traitable';
          break;
        case 500:
          errorMessage = 'Erreur interne du serveur';
          break;
        case 503:
          errorMessage = 'Service temporairement indisponible';
          break;
        default:
          errorMessage = `Erreur ${error.status}: ${error.message}`;
      }
    }
    
    // Ajouter les détails si disponibles
    if (errorDetails) {
      errorMessage += ` - Détails: ${errorDetails}`;
    }
    
    console.error('Message d\'erreur complet:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }

  // Méthodes utilitaires pour le cache local
  getCachedCategories(): Category[] {
    return this.categoriesSubject.value;
  }

  refreshCategories(): void {
    this.getAllCategories().subscribe();
  }

  // Rechercher une catégorie par nom
  findCategoryByName(name: string): Category | undefined {
    return this.categoriesSubject.value.find(
      category => category.name.toLowerCase() === name.toLowerCase()
    );
  }

  // Vérifier si une catégorie existe
  categoryExists(name: string, excludeId?: number): boolean {
    return this.categoriesSubject.value.some(
      category => category.name.toLowerCase() === name.toLowerCase() && 
                 (!excludeId || category.id !== excludeId)
    );
  }

  // Formater les données de catégorie pour l'envoi
  formatCategoryForSubmit(category: Category): any {
    return {
      name: category.name.trim(),
      description: category.description?.trim() || '',
      image: category.image || null
    };
  }

  // Valider les données de catégorie
  validateCategory(category: Partial<Category>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!category.name || category.name.trim().length === 0) {
      errors.push('Le nom de la catégorie est requis');
    }
    
    if (category.name && category.name.trim().length > 100) {
      errors.push('Le nom de la catégorie ne doit pas dépasser 100 caractères');
    }
    
    if (category.description && category.description.length > 500) {
      errors.push('La description ne doit pas dépasser 500 caractères');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}