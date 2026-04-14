import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TokenService } from '../../../services/token.service';
import { FavoryService, FavoriDTO } from '../../../services/favory.service';
import { ProductsService, Product } from '../../../services/products.service';
import { CartService } from '../../../services/cart.service';

@Component({
  selector: 'app-favory',
  templateUrl: './favory.component.html',
  styleUrls: ['./favory.component.css']
})
export class FavoryComponent implements OnInit {
  // Liste des favoris (nouvelle structure DTO)
  favoris: FavoriDTO[] = [];
  
  // État
  isLoading: boolean = true;
  isEmpty: boolean = false;
  isUserLoggedIn: boolean = false;
  
  // Messages
  errorMessage: string = '';
  successMessage: string = '';
  infoMessage: string = '';

  constructor(
    private tokenService: TokenService,
    private favoryService: FavoryService,
    private productsService: ProductsService,
    private cartService: CartService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('❤️ Page Favoris initialisée');
    this.checkUserStatus();
  }

  // Vérifier si l'utilisateur est connecté
  checkUserStatus(): void {
    this.isUserLoggedIn = this.tokenService.isAuthenticated();
    
    if (this.isUserLoggedIn) {
      this.loadFavoris();
    } else {
      this.isLoading = false;
      this.isEmpty = true;
      this.errorMessage = 'Veuillez vous connecter pour voir vos favoris';
    }
  }

  // Charger les favoris
  loadFavoris(): void {
    this.isLoading = true;
    this.clearMessages();
    
    const clientId = this.tokenService.extractUserId();
    if (!clientId) {
      this.showError('Utilisateur non connecté');
      this.isLoading = false;
      return;
    }
    
    console.log(`🔄 Chargement des favoris pour client: ${clientId}`);
    
    this.favoryService.getFavorisByClient(clientId).subscribe({
      next: (favoris: FavoriDTO[]) => {
        console.log(`✅ ${favoris.length} favoris chargés`);
        console.log('📦 Structure des favoris:', favoris);
        
        if (favoris.length === 0) {
          this.isEmpty = true;
          this.favoris = [];
          this.infoMessage = 'Votre liste de favoris est vide';
        } else {
          this.favoris = favoris;
          this.isEmpty = false;
          
          // Debug: Afficher les détails des produits
          this.favoris.forEach((favori, index) => {
            console.log(`📊 Favori ${index + 1}:`, {
              id: favori.id,
              productId: favori.product?.id,
              productName: favori.product?.name,
              price: favori.product?.price,
              hasImage: !!favori.product?.image
            });
          });
        }
        
        this.isLoading = false;
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement des favoris:', error);
        this.showError('Erreur lors du chargement des favoris');
        this.isLoading = false;
        this.isEmpty = true;
      }
    });
  }

  // Supprimer un favori
  removeFavori(favori: FavoriDTO): void {
    if (!favori.id) {
      console.error('Favori ID non défini');
      this.showError('Erreur: ID favori non défini');
      return;
    }
    
    console.log(`🗑️ Tentative de suppression favori: ${favori.id}`);
    
    this.favoryService.deleteFavori(favori.id).subscribe({
      next: (response) => {
        console.log('✅ Réponse suppression:', response);
        
        // Supprimer de la liste locale
        this.favoris = this.favoris.filter(f => f.id !== favori.id);
        
        // Mettre à jour l'état vide si nécessaire
        if (this.favoris.length === 0) {
          this.isEmpty = true;
          this.infoMessage = 'Votre liste de favoris est vide';
        }
        
        this.showSuccess('Produit retiré des favoris');
      },
      error: (error) => {
        console.error('❌ Erreur lors de la suppression:', error);
        this.showError('Erreur lors de la suppression');
      }
    });
  }

  // Ajouter au panier depuis les favoris
  addToCartFromFavori(favori: FavoriDTO): void {
    if (!favori.product) {
      console.error('Produit non trouvé dans le favori');
      this.showError('Produit non trouvé');
      return;
    }
    
    console.log('🛒 Tentative d\'ajout au panier:', favori.product.name);
    
    // Créer un objet Product à partir du DTO
    const product: Product = {
      id: favori.product.id,
      name: favori.product.name,
      description: favori.product.description,
      price: favori.product.price,
      image: favori.product.image || '', // Fournir une valeur par défaut
      inStock: favori.product.inStock,
      category: {
        id: favori.product.category?.id || 0,
        name: favori.product.category?.name || 'Sans catégorie',
        description: '',
        image: ''
      }
    };
    
    const result = this.cartService.addToCart(product);
    
    if (result.success) {
      this.showSuccess('Produit ajouté au panier');
      
      if (result.requiresLogin) {
        this.showInfo('Connectez-vous pour sauvegarder votre panier');
      }
    } else {
      this.showError(result.message);
    }
  }

  // Vérifier si un produit est dans le panier
  isProductInCart(productId: number | undefined): boolean {
    if (!productId) return false;
    return this.cartService.isProductInCart(productId);
  }

  // Voir les détails d'un produit
  viewProductDetails(productId: number | undefined): void {
    if (productId) {
      this.router.navigate(['/product', productId]);
    }
  }

  // Retourner à la page d'accueil
  goToHome(): void {
    this.router.navigate(['/']);
  }

  // Se connecter
  goToLogin(): void {
    this.router.navigate(['/login'], { 
      queryParams: { 
        returnUrl: this.router.url 
      } 
    });
  }

  // Rafraîchir la liste
  refresh(): void {
    this.loadFavoris();
  }

  // Afficher un message de succès
  showSuccess(message: string): void {
    this.successMessage = message;
    setTimeout(() => {
      this.successMessage = '';
    }, 3000);
  }

  // Afficher un message d'erreur
  showError(message: string): void {
    this.errorMessage = message;
    setTimeout(() => {
      this.errorMessage = '';
    }, 5000);
  }

  // Afficher un message d'information
  showInfo(message: string): void {
    this.infoMessage = message;
    setTimeout(() => {
      this.infoMessage = '';
    }, 3000);
  }

  // Effacer tous les messages
  clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.infoMessage = '';
  }

  // Obtenir l'URL de l'image
  getProductImageSrc(favori: FavoriDTO): string {
    if (favori.product?.image) {
      return `http://localhost:8080/images/${favori.product.image}`;
    }
    return 'assets/img/default-product.jpg';
  }

  // Formatage du prix
  formatPrice(price: number | undefined): string {
    return price ? `$${price.toFixed(2)}` : '$0.00';
  }

  // Formater la date
  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (error) {
      return '';
    }
  }
}