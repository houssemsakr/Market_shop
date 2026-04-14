import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductsService, Product } from 'src/app/views/services/products.service';
import { CategoryService } from 'src/app/views/services/category.service';
import { TokenService } from 'src/app/views/services/token.service';
import { CartService } from 'src/app/views/services/cart.service';

@Component({
  selector: 'app-list-products',
  templateUrl: './list-products.component.html',
  styleUrls: ['./list-products.component.css']
})
export class ListProductsComponent implements OnInit {
  products: Product[] = [];
  categoryName: string = '';
  categoryId: number | null = null;
  isLoading: boolean = true;
  noResult: boolean = false;
  
  // Login modal
  showLoginModal: boolean = false;
  loginMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productsService: ProductsService,
    private categoryService: CategoryService,
    private tokenService: TokenService,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.categoryId = +params['id'];
      if (this.categoryId) {
        this.loadCategoryDetails();
        this.loadProductsByCategory();
      }
    });

    // Subscribe to cart changes
    this.cartService.cart$.subscribe(() => {
      // If needed, update UI based on cart changes
    });
  }

  loadCategoryDetails(): void {
    if (this.categoryId) {
      this.categoryService.getCategoryById(this.categoryId).subscribe({
        next: (category) => {
          this.categoryName = category.name;
        },
        error: (error) => {
          console.error('Error loading category:', error);
          this.categoryName = 'Products';
        }
      });
    }
  }

  loadProductsByCategory(): void {
    if (this.categoryId) {
      this.isLoading = true;
      this.productsService.getProductsByCategory(this.categoryId).subscribe({
        next: (data) => {
          console.log('Produits reçus:', data);
          this.products = data;
          this.noResult = this.products.length === 0;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading products:', error);
          this.products = [];
          this.noResult = true;
          this.isLoading = false;
        }
      });
    }
  }

  // Vérifier si le produit est dans le panier
  checkProductInCart(productId: number | undefined): boolean {
    if (!productId) return false;
    return this.cartService.isProductInCart(productId);
  }

  // Méthode principale pour ajouter au panier
  addToCart(productId: number | undefined): void {
    if (!productId) {
      console.error('Product ID is undefined');
      return;
    }
    
    const product = this.products.find(p => p.id === productId);
    
    if (product) {
      console.log('🛍️ Tentative d\'ajout au panier:', product.name);
      
      const result = this.cartService.addToCart(product);
      
      if (result.success) {
        console.log('✅ Produit ajouté:', result.message);
        
        // Vérifier si l'utilisateur doit se connecter
        if (result.requiresLogin) {
          // Utilisateur NON authentifié : afficher la modale
          this.loginMessage = result.message + '\n\nConnectez-vous pour sauvegarder votre panier définitivement.';
          this.showLoginModal = true;
        } else {
          // Utilisateur AUTHENTIFIÉ : simple notification
          alert(result.message);
        }
      } else {
        // Erreur d'ajout
        alert('❌ ' + result.message);
      }
    }
  }

  // Ouvrir la modale de login
  openLoginModal(message: string = ''): void {
    this.loginMessage = message || 'Veuillez vous connecter pour ajouter des articles à votre panier.';
    this.showLoginModal = true;
  }

  // Fermer la modale
  closeLoginModal(): void {
    this.showLoginModal = false;
    this.loginMessage = '';
  }

  // Rediriger vers la page de login
  redirectToLogin(): void {
    this.closeLoginModal();
    this.router.navigate(['/login']);
  }

  // Rediriger vers la page d'inscription
  redirectToSignup(): void {
    this.closeLoginModal();
    this.router.navigate(['/signup']);
  }

  // Après connexion réussie depuis la modale
  onLoginSuccess(): void {
    console.log('🔄 Connexion réussie, synchronisation du panier...');
    
    // Synchroniser le panier temporaire
    this.cartService.syncCartAfterLogin();
    
    // Fermer la modale
    this.closeLoginModal();
    
    // Afficher un message de confirmation
    alert('✅ Connexion réussie ! Votre panier temporaire a été sauvegardé dans votre compte.');
    
    // Rafraîchir l'affichage des boutons
    this.products.forEach(product => {
      if (product.id) {
        this.checkProductInCart(product.id);
      }
    });
  }

  // Vérifier si l'utilisateur est connecté
  isUserLoggedIn(): boolean {
    return this.tokenService.isAuthenticated();
  }

  // Gestion des images produits
  getProductImageSrc(product: Product): string {
    if (product.image) {
      return `http://localhost:8080/images/${product.image}`;
    }
    
    return 'assets/img/default-product.jpg';
  }

  onImageError(event: any): void {
    event.target.src = 'assets/img/default-product.jpg';
  }

  // Méthode utilitaire pour obtenir l'ID du produit
  getProductId(product: Product): number {
    return product.id || 0;
  }
}