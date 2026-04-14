import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CartService, CartItem, Cart } from '../../../services/cart.service';
import { TokenService } from '../../../services/token.service';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent implements OnInit {
  cartItems: any[] = [];
  isLoggedIn: boolean = false;
  discountCode: string = '';
  showLoginModal: boolean = false;
  
  // Messages
  successMessage: string = '';
  errorMessage: string = '';
  
  // Pour le modal checkout
  showCheckoutModal: boolean = false;
  checkoutData: any = {};

  constructor(
    private cartService: CartService,
    private tokenService: TokenService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCart();
    this.checkLoginStatus();
    
    // S'abonner aux changements du panier
    this.cartService.cart$.subscribe(cart => {
      this.updateCartFromStorage(cart);
    });
  }

  // =========================
  // CHARGER LE PANIER
  // =========================
  loadCart(): void {
    const cart = this.cartService.getCart();
    this.updateCartFromStorage(cart);
  }

  updateCartFromStorage(cart: Cart): void {
    this.cartItems = cart.items.map(item => ({
      productId: item.productId,
      productName: item.productName,
      productPrice: item.price,
      itemQuantity: item.quantity,
      productImage: item.image,
      categoryId: item.categoryId,
      description: item.description,
      inStock: item.inStock,
      addedAt: item.addedAt
    }));
  }

  // =========================
  // VÉRIFIER LA CONNEXION
  // =========================
  checkLoginStatus(): void {
    this.isLoggedIn = this.tokenService.isAuthenticated();
  }

  // =========================
  // CALCULER LE PRIX TOTAL
  // =========================
  calculateTotalPrice(): number {
    return this.cartItems.reduce((total, item) => {
      return total + (item.productPrice * item.itemQuantity);
    }, 0);
  }

  // =========================
  // METTRE À JOUR LA QUANTITÉ
  // =========================
  updateCart(productId: number, quantity: number): void {
    if (quantity < 1) {
      this.showError('La quantité doit être au moins de 1');
      return;
    }
    
    if (quantity > 100) {
      this.showError('La quantité maximum est de 100');
      return;
    }
    
    const success = this.cartService.updateQuantity(productId, quantity);
    
    if (success) {
      // Recharger le panier
      this.loadCart();
      this.showSuccess('Quantité mise à jour');
    } else {
      this.showError('Erreur lors de la mise à jour de la quantité');
    }
  }

  // =========================
  // GESTION DU KEYUP POUR LA QUANTITÉ
  // =========================
  onQuantityKeyUp(event: KeyboardEvent, productId: number): void {
    // Empêcher la saisie de caractères non numériques
    if (['e', 'E', '+', '-'].includes(event.key)) {
      event.preventDefault();
      return;
    }
    
    const input = event.target as HTMLInputElement;
    const value = parseInt(input.value);
    
    if (isNaN(value) || value < 1) {
      input.value = '1';
      this.updateCart(productId, 1);
    } else if (value > 100) {
      input.value = '100';
      this.updateCart(productId, 100);
    }
  }

  // =========================
  // SÉLECTIONNER LE TEXTE DE L'INPUT
  // =========================
  selectInput(event: MouseEvent): void {
    const input = event.target as HTMLInputElement;
    if (input && input.select) {
      input.select();
    }
  }

  // =========================
  // SUPPRIMER UN ARTICLE
  // =========================
  removeItem(productId: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet article du panier ?')) {
      const success = this.cartService.removeFromCart(productId);
      
      if (success) {
        this.loadCart();
        this.showSuccess('Article supprimé du panier');
      } else {
        this.showError('Erreur lors de la suppression de l\'article');
      }
    }
  }

  // =========================
  // VIDER LE PANIER
  // =========================
  removeAllItems(): void {
    if (this.cartItems.length === 0) {
      this.showError('Le panier est déjà vide');
      return;
    }
    
    if (confirm('Êtes-vous sûr de vouloir vider tout le panier ?')) {
      this.cartService.clearCart();
      this.loadCart();
      this.showSuccess('Panier vidé avec succès');
    }
  }

  // =========================
  // VÉRIFIER LA QUANTITÉ
  // =========================
  checkQuantity(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = parseInt(input.value);
    
    if (isNaN(value) || value < 1) {
      input.value = '1';
    } else if (value > 100) {
      input.value = '100';
    }
  }

  // =========================
  // OUVRIR MODAL DE CONNEXION
  // =========================
  openLoginModal(): void {
    this.showLoginModal = true;
  }

  closeLoginModal(): void {
    this.showLoginModal = false;
  }

  redirectToLogin(): void {
    this.closeLoginModal();
    this.router.navigate(['/login'], {
      queryParams: { returnUrl: '/cart' }
    });
  }

  // =========================
  // CHECKOUT
  // =========================
  openCheckoutModal(): void {
    if (!this.isLoggedIn) {
      this.showLoginModal = true;
      return;
    }
    
    if (this.cartItems.length === 0) {
      this.showError('Votre panier est vide');
      return;
    }
    
    this.checkoutData = {
      totalAmount: this.calculateTotalPrice(),
      items: this.cartItems,
      itemCount: this.cartItems.length
    };
    
    this.showCheckoutModal = true;
  }

  closeCheckoutModal(): void {
    this.showCheckoutModal = false;
    this.checkoutData = {};
  }

  // =========================
  // CONTINUER LES ACHATS
  // =========================
  continueShopping(): void {
    this.router.navigate(['/']);
  }

  // =========================
  // APPLIQUER CODE PROMO
  // =========================
  applyDiscount(): void {
    if (!this.discountCode) {
      this.showError('Veuillez entrer un code promo');
      return;
    }
    
    // Logique d'application du code promo
    // À implémenter selon votre système
    this.showSuccess(`Code promo "${this.discountCode}" appliqué`);
    this.discountCode = '';
  }

  // =========================
  // GÉNÉRER UNE COMMANDE ET REDIRIGER VERS PAYMENT
  // =========================
  generateOrder(): void {
    if (!this.isLoggedIn) {
      this.openLoginModal();
      return;
    }
    
    if (this.cartItems.length === 0) {
      this.showError('Votre panier est vide');
      return;
    }
    
    // Préparer les données du panier pour la page de paiement
    const orderSummary = {
      items: this.cartItems.map(item => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.itemQuantity,
        unitPrice: item.productPrice,
        total: item.productPrice * item.itemQuantity
      })),
      totalAmount: this.calculateTotalPrice(),
      itemCount: this.cartItems.length,
      clientId: this.tokenService.extractUserId()
    };
    
    // Sauvegarder dans le localStorage pour la page de paiement
    localStorage.setItem('pendingOrder', JSON.stringify(orderSummary));
    
    // Rediriger vers la page de paiement
    this.router.navigate(['/payment']);
    this.closeCheckoutModal();
  }

  // =========================
  // UTILITAIRES
  // =========================
  showSuccess(message: string): void {
    this.successMessage = message;
    this.errorMessage = '';
    
    setTimeout(() => {
      this.successMessage = '';
    }, 3000);
  }

  showError(message: string): void {
    this.errorMessage = message;
    this.successMessage = '';
    
    setTimeout(() => {
      this.errorMessage = '';
    }, 3000);
  }
}