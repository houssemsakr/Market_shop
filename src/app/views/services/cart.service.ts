import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { TokenService } from './token.service';

export interface CartItem {
  id: number;
  productId: number;
  productName: string;
  price: number;
  quantity: number;
  image?: string;
  categoryId?: number;
  description?: string;
  inStock?: boolean;
  addedAt: Date;
}

export interface Cart {
  clientId: number | null;
  items: CartItem[];
  total: number;
  itemCount: number;
  isTemporary?: boolean;
  lastUpdated: Date;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly CART_KEY = 'cart';
  private cartSubject = new BehaviorSubject<Cart>(this.getCartFromStorage());
  cart$ = this.cartSubject.asObservable();

  constructor(private tokenService: TokenService) {}

  // =========================
  // INITIALIZE OR GET CART
  // =========================
  private getCartFromStorage(): Cart {
    const cartJson = localStorage.getItem(this.CART_KEY);
    
    if (cartJson) {
      try {
        const cart = JSON.parse(cartJson);
        return this.validateCartStructure(cart);
      } catch (error) {
        console.error('❌ Erreur parsing cart JSON:', error);
        return this.createNewCart();
      }
    }
    
    return this.createNewCart();
  }

  // =========================
  // VALIDER LA STRUCTURE DU PANIER
  // =========================
  private validateCartStructure(cart: any): Cart {
    const validatedCart: Cart = {
      clientId: cart.clientId || null,
      items: Array.isArray(cart.items) ? cart.items.map((item: any) => ({
        id: item.id || Date.now() + Math.random(),
        productId: item.productId || item.id,
        productName: item.productName || item.name || 'Produit inconnu',
        price: item.price || 0,
        quantity: item.quantity || 1,
        image: item.image,
        categoryId: item.categoryId,
        description: item.description,
        inStock: item.inStock !== undefined ? item.inStock : true,
        addedAt: item.addedAt ? new Date(item.addedAt) : new Date()
      })) : [],
      total: cart.total || 0,
      itemCount: cart.itemCount || 0,
      isTemporary: cart.isTemporary !== undefined ? cart.isTemporary : !this.tokenService.isAuthenticated(),
      lastUpdated: cart.lastUpdated ? new Date(cart.lastUpdated) : new Date()
    };
    
    this.updateCartTotals(validatedCart);
    return validatedCart;
  }

  // =========================
  // CRÉER UN NOUVEAU PANIER
  // =========================
  private createNewCart(): Cart {
    const isAuthenticated = this.tokenService.isAuthenticated();
    const clientId = isAuthenticated ? this.tokenService.extractUserId() : null;
    
    return {
      clientId: clientId,
      items: [],
      total: 0,
      itemCount: 0,
      isTemporary: !isAuthenticated,
      lastUpdated: new Date()
    };
  }

  // =========================
  // SAUVEGARDER LE PANIER
  // =========================
  private saveCartToStorage(cart: Cart): void {
    cart.lastUpdated = new Date();
    localStorage.setItem(this.CART_KEY, JSON.stringify(cart));
  }

  // =========================
  // AJOUTER AU PANIER - VERSION CORRIGÉE
  // =========================
  addToCart(product: any): { success: boolean; message: string; requiresLogin?: boolean } {
    console.log('🛒 === AJOUT AU PANIER ===');
    
    // Vérifier si le produit a un ID
    if (!product || !product.id) {
      console.error('❌ Produit invalide');
      return {
        success: false,
        message: 'Produit invalide'
      };
    }

    // Vérifier si l'utilisateur est authentifié
    const isAuthenticated = this.tokenService.isAuthenticated();
    console.log('🔐 Utilisateur authentifié?:', isAuthenticated);
    
    // Obtenir le panier actuel
    let cart = this.getCartFromStorage();
    
    if (!isAuthenticated) {
      console.log('👤 Utilisateur NON authentifié - Panier temporaire');
      
      // Marquer comme temporaire
      cart.isTemporary = true;
      cart.clientId = null;
      
      // Ajouter le produit
      this.addProductToCart(cart, product);
      
      // Sauvegarder
      this.saveCartToStorage(cart);
      this.cartSubject.next(cart);
      
      return {
        success: true,
        message: `${product.name} ajouté au panier temporaire!`,
        requiresLogin: true // ← IMPORTANT: true pour déclencher la modale
      };
    }
    
    // Utilisateur AUTHENTIFIÉ
    console.log('✅ Utilisateur authentifié - Panier permanent');
    
    // S'assurer que le panier est permanent
    cart.isTemporary = false;
    cart.clientId = this.tokenService.extractUserId();
    
    // Ajouter le produit
    this.addProductToCart(cart, product);
    
    // Sauvegarder
    this.saveCartToStorage(cart);
    this.cartSubject.next(cart);
    
    return {
      success: true,
      message: `${product.name} ajouté au panier avec succès!`,
      requiresLogin: false // ← false car l'utilisateur est déjà connecté
    };
  }

  // =========================
  // AJOUTER UN PRODUIT AU PANIER
  // =========================
  private addProductToCart(cart: Cart, product: any): void {
    const existingItemIndex = cart.items.findIndex(item => item.productId === product.id);
    
    if (existingItemIndex > -1) {
      // Augmenter la quantité
      cart.items[existingItemIndex].quantity += 1;
    } else {
      // Ajouter un nouvel élément
      const newItem: CartItem = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        productId: product.id,
        productName: product.name || 'Produit sans nom',
        price: product.price || 0,
        quantity: 1,
        image: product.image,
        categoryId: product.category?.id,
        description: product.description,
        inStock: product.inStock !== undefined ? product.inStock : true,
        addedAt: new Date()
      };
      
      cart.items.push(newItem);
    }
    
    // Mettre à jour les totaux
    this.updateCartTotals(cart);
  }

  // =========================
  // METTRE À JOUR LES TOTAUX
  // =========================
  private updateCartTotals(cart: Cart): void {
    cart.total = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cart.itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  // =========================
  // SYNCHRONISER LE PANIER APRÈS CONNEXION
  // =========================
  syncCartAfterLogin(): void {
    console.log('🔄 Synchronisation du panier après connexion...');
    
    const cart = this.getCartFromStorage();
    
    if (cart.isTemporary) {
      // Convertir le panier temporaire en permanent
      cart.isTemporary = false;
      cart.clientId = this.tokenService.extractUserId();
      
      this.saveCartToStorage(cart);
      this.cartSubject.next(cart);
      
      console.log('✅ Panier temporaire converti en panier permanent');
    }
  }

  // =========================
  // AUTRES MÉTHODES
  // =========================
  getCart(): Cart {
    return this.getCartFromStorage();
  }

  getCartItems(): CartItem[] {
    const cart = this.getCartFromStorage();
    return cart.items;
  }

  getItemCount(): number {
    const cart = this.getCartFromStorage();
    return cart.itemCount;
  }

  getTotalPrice(): number {
    const cart = this.getCartFromStorage();
    return cart.total;
  }

  isProductInCart(productId: number): boolean {
    const cart = this.getCartFromStorage();
    return cart.items.some(item => item.productId === productId);
  }

  updateQuantity(productId: number, quantity: number): boolean {
    const cart = this.getCartFromStorage();
    const itemIndex = cart.items.findIndex(item => item.productId === productId);
    
    if (itemIndex > -1) {
      if (quantity <= 0) {
        cart.items.splice(itemIndex, 1);
      } else {
        cart.items[itemIndex].quantity = quantity;
      }
      
      this.updateCartTotals(cart);
      this.saveCartToStorage(cart);
      this.cartSubject.next(cart);
      return true;
    }
    
    return false;
  }

  removeFromCart(productId: number): boolean {
    const cart = this.getCartFromStorage();
    const initialLength = cart.items.length;
    
    cart.items = cart.items.filter(item => item.productId !== productId);
    
    if (cart.items.length !== initialLength) {
      this.updateCartTotals(cart);
      this.saveCartToStorage(cart);
      this.cartSubject.next(cart);
      return true;
    }
    
    return false;
  }

  clearCart(): void {
    const cart = this.createNewCart();
    this.saveCartToStorage(cart);
    this.cartSubject.next(cart);
    console.log('🧹 Panier vidé');
  }

  debugCart(): void {
    const cart = this.getCartFromStorage();
    console.log('🔍 Panier - Articles:', cart.itemCount, 'Temporaire:', cart.isTemporary);
  }
}