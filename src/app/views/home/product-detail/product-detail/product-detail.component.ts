import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ProductsService, Product } from 'src/app/views/services/products.service';
import { TokenService } from 'src/app/views/services/token.service';
import { CartService } from 'src/app/views/services/cart.service';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.css']
})
export class ProductDetailComponent implements OnInit {
  product: Product | null = null;
  productId: number | null = null;
  isLoading: boolean = true;
  isLoggedIn: boolean = false;
  isInCart: boolean = false;
  
  // Login modal
  showLoginModal: boolean = false;
  loginMessage: string = '';
  
  // Temporary alert
  showAlert: boolean = false;
  alertMessage: string = '';
  alertType: 'success' | 'danger' = 'success';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productsService: ProductsService,
    private tokenService: TokenService,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.productId = +params['id'];
      if (this.productId) {
        this.loadProductDetails();
      }
    });

    this.checkLoginStatus();
    this.checkCartStatus();
    
    // Subscribe to cart changes
    this.cartService.cart$.subscribe(() => {
      this.checkCartStatus();
    });
  }

  loadProductDetails(): void {
    if (this.productId) {
      this.isLoading = true;
      this.productsService.getProductById(this.productId).subscribe({
        next: (data) => {
          this.product = data;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading product:', error);
          this.isLoading = false;
          this.product = null;
        }
      });
    }
  }

  checkLoginStatus(): void {
    this.isLoggedIn = this.tokenService.isAuthenticated();
  }

  checkCartStatus(): void {
    if (this.product?.id) {
      this.isInCart = this.cartService.isProductInCart(this.product.id);
    }
  }

  addToCart(): void {
    if (!this.product?.id) return;
    
    console.log('Tentative d\'ajout au panier pour le produit:', this.product.id);
    
    const result = this.cartService.addToCart(this.product);
    
    console.log('Résultat ajout panier:', result);
    
    if (result.success) {
      // Mettre à jour l'état du panier
      this.checkCartStatus();
      
      // Si c'était un panier temporaire, proposer la connexion
      if (result.requiresLogin) {
        this.loginMessage = result.message;
        this.showLoginModal = true;
      } else {
        // Afficher un message de succès
        this.showAlertMessage(result.message, 'success');
      }
    } else {
      if (result.requiresLogin) {
        this.loginMessage = result.message;
        this.showLoginModal = true;
      } else {
        this.showAlertMessage(result.message, 'danger');
      }
    }
  }

  openLoginModal(): void {
    if (!this.product?.id) return;
    
    // Vérifier si l'utilisateur est connecté
    if (this.tokenService.isAuthenticated()) {
      // User is logged in, add to cart directly
      this.addToCart();
    } else {
      // User is not logged in, show login modal
      this.loginMessage = 'Vous devez être connecté pour ajouter des articles à votre panier permanent.';
      this.showLoginModal = true;
    }
  }

  closeLoginModal(): void {
    this.showLoginModal = false;
    this.loginMessage = '';
  }

  redirectToLogin(): void {
    // Fermer la modale d'abord
    this.closeLoginModal();
    
    // Sauvegarder le produit ID pour l'ajouter après connexion
    if (this.product?.id) {
      localStorage.setItem('pendingProductAfterLogin', this.product.id.toString());
    }
    
    // Sauvegarder l'URL de retour
    const returnUrl = this.router.url;
    localStorage.setItem('returnUrlAfterLogin', returnUrl);
    
    // Rediriger vers la page de login
    this.router.navigate(['/login'])
      .then(success => {
        if (!success) {
          console.error('La redirection vers /login a échoué');
          // Essayer une autre approche
          window.location.href = '/login';
        }
      })
      .catch(error => {
        console.error('Erreur lors de la redirection:', error);
        window.location.href = '/login';
      });
  }

  // Méthode pour afficher une alerte
  showAlertMessage(message: string, type: 'success' | 'danger' = 'success'): void {
    this.alertMessage = message;
    this.alertType = type;
    this.showAlert = true;
    
    // Auto-dismiss after 3 seconds
    setTimeout(() => {
      this.showAlert = false;
    }, 3000);
  }

  closeAlert(): void {
    this.showAlert = false;
  }

  getProductImageSrc(): string {
    if (this.product?.image) {
      return `http://localhost:8080/images/${this.product.image}`;
    }
    
    return 'assets/img/default-product.jpg';
  }

  onImageError(event: any): void {
    event.target.src = 'assets/img/default-product.jpg';
  }

  getProductCategoryId(): number | null {
    return this.product?.category?.id || null;
  }
}