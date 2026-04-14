import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { Category, CategoryService } from 'src/app/views/services/category.service';
import { ProductsService, Product } from 'src/app/views/services/products.service';
import { CartService } from 'src/app/views/services/cart.service';
import { TokenService } from 'src/app/views/services/token.service';
import { FavoryService } from 'src/app/views/services/favory.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.css']
})
export class HomepageComponent implements OnInit, OnDestroy {
  categories: Category[] = [];
  allProducts: Product[] = [];
  filteredProducts: Product[] = [];
  
  // États de chargement
  isLoadingCategories: boolean = true;
  isLoadingProducts: boolean = true;
  
  // Catégorie sélectionnée
  selectedCategoryId: number | null = null;
  selectedCategoryName: string = 'All Products';
  
  // Recherche
  searchTerm: string | null = null;
  
  // Login modal
  showLoginModal: boolean = false;
  loginMessage: string = '';
  
  // Favoris
  favorisMap: Map<number, boolean> = new Map(); // Pour stocker l'état des favoris par produit
  isLoadingFavoris: boolean = false;
  isProcessingFavori: Map<number, boolean> = new Map(); // Pour éviter les clics multiples
  
  // Subscriptions
  private cartSubscription: Subscription = new Subscription();
  private routeSubscription: Subscription = new Subscription();

  constructor(
    private categoryService: CategoryService,
    private productsService: ProductsService,
    private cartService: CartService,
    private tokenService: TokenService,
    private favoryService: FavoryService,
    private router: Router,
    private route: ActivatedRoute,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    console.log('🏠 Homepage initialisée');
    
    // S'abonner aux changements des paramètres de l'URL
    this.routeSubscription = this.route.queryParams.subscribe(params => {
      if (params['search']) {
        this.searchTerm = decodeURIComponent(params['search']);
        console.log('🔍 Terme de recherche détecté:', this.searchTerm);
        this.searchProducts(this.searchTerm);
      } else {
        this.searchTerm = null;
        this.loadCategories();
        this.loadAllProducts();
      }
    });
    
    // S'abonner aux changements du panier
    this.cartSubscription = this.cartService.cart$.subscribe(() => {
      console.log('🔄 Panier mis à jour, rafraîchissement des boutons');
    });
    
    // Charger les favoris si l'utilisateur est connecté
    if (this.isUserLoggedIn()) {
      console.log('👤 Utilisateur connecté, chargement des favoris...');
      this.loadFavorisForProducts();
    } else {
      console.log('👤 Utilisateur non connecté');
    }
  }

  ngOnDestroy(): void {
    // Nettoyer les subscriptions
    if (this.cartSubscription) {
      this.cartSubscription.unsubscribe();
    }
    if (this.routeSubscription) {
      this.routeSubscription.unsubscribe();
    }
  }

  loadCategories(): void {
    this.isLoadingCategories = true;
    this.categoryService.getAllCategories().subscribe({
      next: (data) => {
        this.categories = data;
        console.log(`📁 ${data.length} catégories chargées`);
        this.isLoadingCategories = false;
      },
      error: (error) => {
        console.error('Error loading categories:', error);
        this.categories = this.categoryService.getCachedCategories();
        this.isLoadingCategories = false;
      }
    });
  }

  loadAllProducts(): void {
    this.isLoadingProducts = true;
    this.productsService.getAllProducts().subscribe({
      next: (data) => {
        console.log(`📦 ${data.length} produits reçus`);
        this.allProducts = data;
        this.filteredProducts = [...this.allProducts];
        this.isLoadingProducts = false;
        
        // Charger les favoris pour chaque produit
        this.loadFavorisForProducts();
      },
      error: (error) => {
        console.error('Error loading products:', error);
        this.allProducts = [];
        this.filteredProducts = [];
        this.isLoadingProducts = false;
      }
    });
  }

  // Nouvelle méthode pour rechercher des produits
  searchProducts(searchTerm: string): void {
    if (!searchTerm || searchTerm.trim() === '') {
      this.showAllProducts();
      return;
    }
    
    this.isLoadingProducts = true;
    this.selectedCategoryId = null;
    this.selectedCategoryName = 'Search Results';
    
    console.log(`🔍 Recherche de produits avec: "${searchTerm}"`);
    
    this.productsService.getProductsByName(searchTerm).subscribe({
      next: (data) => {
        console.log(`📦 ${data.length} produits trouvés pour "${searchTerm}"`);
        this.filteredProducts = data;
        this.isLoadingProducts = false;
        
        // Charger les favoris pour les produits trouvés
        this.loadFavorisForProducts();
      },
      error: (error) => {
        console.error('Error searching products:', error);
        this.filteredProducts = [];
        this.isLoadingProducts = false;
      }
    });
  }

  // Nettoyer la recherche
  clearSearch(): void {
    this.searchTerm = null;
    this.router.navigate(['/'], { queryParams: {} });
    this.showAllProducts();
  }

  // Mettre en évidence le terme de recherche dans le texte
  highlightSearchTerm(text: string, limit?: number): SafeHtml {
    if (!this.searchTerm || !text) {
      const displayText = limit ? (text || '').slice(0, limit) + '...' : text || '';
      return this.sanitizer.bypassSecurityTrustHtml(displayText);
    }
    
    const searchRegex = new RegExp(`(${this.searchTerm})`, 'gi');
    let highlightedText = text.replace(searchRegex, '<span class="search-highlight">$1</span>');
    
    if (limit && highlightedText.length > limit) {
      highlightedText = highlightedText.slice(0, limit) + '...';
    }
    
    return this.sanitizer.bypassSecurityTrustHtml(highlightedText);
  }

  filterByCategory(categoryId: number): void {
    this.searchTerm = null;
    this.selectedCategoryId = categoryId;
    
    const selectedCategory = this.categories.find(c => c.id === categoryId);
    this.selectedCategoryName = selectedCategory ? selectedCategory.name : 'Products';
    
    // Nettoyer l'URL des paramètres de recherche
    this.router.navigate(['/'], { queryParams: {} });
    
    if (categoryId) {
      this.isLoadingProducts = true;
      this.productsService.getProductsByCategory(categoryId).subscribe({
        next: (data) => {
          console.log(`📦 ${data.length} produits par catégorie`);
          this.filteredProducts = data;
          this.isLoadingProducts = false;
        },
        error: (error) => {
          console.error('Error loading products by category:', error);
          this.filteredProducts = [];
          this.isLoadingProducts = false;
        }
      });
    } else {
      this.showAllProducts();
    }
  }

  showAllProducts(): void {
    this.selectedCategoryId = null;
    this.selectedCategoryName = 'All Products';
    this.searchTerm = null;
    this.filteredProducts = [...this.allProducts];
    
    // Nettoyer l'URL des paramètres de recherche
    this.router.navigate(['/'], { queryParams: {} });
  }

  // Charger les favoris pour tous les produits
  loadFavorisForProducts(): void {
    if (!this.isUserLoggedIn()) {
      console.log('👤 Utilisateur non connecté, pas de chargement des favoris');
      return;
    }
    
    const clientId = this.tokenService.extractUserId();
    if (!clientId) {
      console.log('❌ ID client non trouvé');
      return;
    }
    
    console.log(`🔄 Chargement des favoris pour client: ${clientId}`);
    
    this.isLoadingFavoris = true;
    this.favoryService.getFavorisByClient(clientId).subscribe({
      next: (favoris) => {
        console.log(`✅ ${favoris.length} favoris chargés`);
        
        // Initialiser la map des favoris
        this.favorisMap.clear();
        
        // Marquer les produits qui sont dans les favoris
        favoris.forEach(favori => {
          if (favori.product && favori.product.id) {
            this.favorisMap.set(favori.product.id, true);
            console.log(`❤️ Produit ${favori.product.id} marqué comme favori`);
          }
        });
        
        this.isLoadingFavoris = false;
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement des favoris:', error);
        this.isLoadingFavoris = false;
        // Réinitialiser la map en cas d'erreur
        this.favorisMap.clear();
      }
    });
  }

  // Vérifier si un produit est dans les favoris
  isProductInFavoris(productId: number | undefined): boolean {
    if (!productId) return false;
    return this.favorisMap.get(productId) || false;
  }

  // Vérifier si un produit est en cours de traitement
  isProcessingFavoriForProduct(productId: number | undefined): boolean {
    if (!productId) return false;
    return this.isProcessingFavori.get(productId) || false;
  }

  // Basculer l'état d'un favori
  toggleFavori(product: Product): void {
    if (!product.id) {
      console.error('Product ID is undefined');
      return;
    }
    
    // Éviter les clics multiples
    if (this.isProcessingFavori.get(product.id)) {
      console.log('⏳ Favori en cours de traitement...');
      return;
    }
    
    // Vérifier si l'utilisateur est connecté
    if (!this.isUserLoggedIn()) {
      this.openLoginModal('Veuillez vous connecter pour ajouter des produits à vos favoris.');
      return;
    }
    
    const clientId = this.tokenService.extractUserId();
    if (!clientId) {
      this.openLoginModal('Veuillez vous connecter pour ajouter des produits à vos favoris.');
      return;
    }
    
    const productId = product.id;
    const isCurrentlyFavori = this.isProductInFavoris(productId);
    
    console.log(`🔄 Toggle favori: Client ${clientId}, Produit ${productId}, Déjà favori: ${isCurrentlyFavori}`);
    
    // Marquer comme en cours de traitement
    this.isProcessingFavori.set(productId, true);
    
    if (isCurrentlyFavori) {
      // Supprimer le favori
      this.removeFromFavoris(clientId, productId);
    } else {
      // Ajouter le favori - avec vérification
      this.checkAndAddToFavoris(clientId, productId);
    }
  }

  // Nouvelle méthode pour vérifier avant d'ajouter
  checkAndAddToFavoris(clientId: number, productId: number): void {
    console.log(`🔍 Vérification avant ajout: Client ${clientId}, Produit ${productId}`);
    
    // D'abord vérifier avec l'API si le produit est déjà favori
    this.favoryService.checkIfProductInFavoris(clientId, productId).subscribe({
      next: (isFavori) => {
        if (isFavori) {
          console.log(`✅ Produit ${productId} déjà dans les favoris, mise à jour locale`);
          // Mettre à jour localement
          this.favorisMap.set(productId, true);
          this.showFavoriFeedback('Ce produit est déjà dans vos favoris', 'info');
          this.isProcessingFavori.set(productId, false);
        } else {
          console.log(`➕ Produit ${productId} n'est pas dans les favoris, ajout...`);
          // Ajouter aux favoris
          this.addToFavoris(clientId, productId);
        }
      },
      error: (error) => {
        console.error('❌ Erreur lors de la vérification:', error);
        // En cas d'erreur, essayer d'ajouter quand même
        this.addToFavoris(clientId, productId);
      }
    });
  }

  syncFavorisAfterAction(): void {
    if (this.isUserLoggedIn()) {
      const clientId = this.tokenService.extractUserId();
      if (clientId) {
        this.loadFavorisForProducts();
      }
    }
  }

  // Modifier la méthode addToFavoris
  addToFavoris(clientId: number, productId: number): void {
    console.log(`➕ Tentative d'ajout aux favoris: Client ${clientId}, Produit ${productId}`);
    
    this.favoryService.addFavoriByClient(clientId, productId).subscribe({
      next: (response) => {
        console.log('✅ Réponse de l\'API:', response);
        
        if (response.success) {
          this.favorisMap.set(productId, true);
          this.showFavoriFeedback(response.message || 'Produit ajouté aux favoris!', 'success');
        } else {
          // Gérer les cas comme "déjà dans les favoris"
          if (response.error?.includes('déjà dans vos favoris')) {
            console.log(`⚠️ Produit ${productId} déjà favori, mise à jour locale`);
            this.favorisMap.set(productId, true); // Mettre à jour localement
            this.showFavoriFeedback(response.error, 'info');
          } else {
            this.showFavoriFeedback(response.error || 'Erreur lors de l\'ajout', 'error');
          }
        }
        this.isProcessingFavori.set(productId, false);
        this.syncFavorisAfterAction();
      },
      error: (error) => {
        console.error('❌ Erreur API:', error);
        let errorMessage = 'Erreur lors de l\'ajout aux favoris';
        
        if (error.error?.error) {
          errorMessage = error.error.error;
          // Si c'est parce que le produit est déjà favori
          if (errorMessage.includes('déjà dans vos favoris')) {
            console.log(`⚠️ Produit ${productId} déjà favori, mise à jour locale`);
            this.favorisMap.set(productId, true); // Mettre à jour localement
            this.showFavoriFeedback(errorMessage, 'info');
            this.isProcessingFavori.set(productId, false);
            return;
          }
        }
        
        this.showFavoriFeedback(errorMessage, 'error');
        this.isProcessingFavori.set(productId, false);
      }
    });
  }

  // Modifier la méthode removeFromFavoris
  removeFromFavoris(clientId: number, productId: number): void {
    console.log(`➖ Tentative de suppression des favoris: Client ${clientId}, Produit ${productId}`);
    
    // D'abord, on peut mettre à jour localement pour une réponse immédiate
    this.favorisMap.set(productId, false);
    
    // Puis essayer de supprimer côté serveur
    this.favoryService.removeFavoriByClient(clientId, productId).subscribe({
      next: (response) => {
        console.log('✅ Réponse de suppression:', response);
        
        if (response.success) {
          this.showFavoriFeedback(response.message || 'Produit retiré des favoris', 'info');
        } else {
          // Si échec côté serveur, on remet à true localement
          this.favorisMap.set(productId, true);
          this.showFavoriFeedback(response.error || 'Erreur lors de la suppression', 'error');
        }
        this.isProcessingFavori.set(productId, false);
      },
      error: (error) => {
        console.error('❌ Erreur lors de la suppression:', error);
        // Si échec côté serveur, on remet à true localement
        this.favorisMap.set(productId, true);
        this.showFavoriFeedback('Erreur lors de la suppression des favoris', 'error');
        this.isProcessingFavori.set(productId, false);
      }
    });
  }

  // Afficher un feedback pour les favoris
  showFavoriFeedback(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
    console.log(`${type.toUpperCase()}: ${message}`);
    
    // Vous pouvez remplacer ceci par un toast/snackbar
    if (type === 'error') {
      alert('❌ ' + message);
    } else if (type === 'success') {
      // Optionnel: afficher un toast de succès
      // this.toastr.success(message, 'Succès');
    } else {
      // Optionnel: afficher un toast d'information
      // this.toastr.info(message, 'Information');
    }
  }

  isProductInCart(productId: number | undefined): boolean {
    if (!productId) return false;
    return this.cartService.isProductInCart(productId);
  }

  addToCart(product: Product): void {
    if (!product.id) {
      console.error('Product ID is undefined');
      return;
    }
    
    console.log('🛒 Tentative d\'ajout au panier:', product.name);
    
    const result = this.cartService.addToCart(product);
    
    if (result.success) {
      console.log('✅ Produit ajouté:', result.message);
      
      if (result.requiresLogin) {
        this.loginMessage = result.message + '\n\nConnectez-vous pour sauvegarder votre panier définitivement.';
        this.showLoginModal = true;
      }
    } else {
      alert('❌ ' + result.message);
    }
  }

  openLoginModal(message: string = ''): void {
    this.loginMessage = message || 'Veuillez vous connecter pour ajouter des articles à votre panier.';
    this.showLoginModal = true;
  }

  closeLoginModal(): void {
    this.showLoginModal = false;
    this.loginMessage = '';
  }

  redirectToLogin(): void {
    this.closeLoginModal();
    this.router.navigate(['/login']);
  }

  redirectToSignup(): void {
    this.closeLoginModal();
    this.router.navigate(['/signup']);
  }

  onLoginSuccess(): void {
    console.log('🔄 Connexion réussie, synchronisation du panier...');
    this.cartService.syncCartAfterLogin();
    this.closeLoginModal();
    console.log('✅ Panier synchronisé, boutons mis à jour');
    
    // Recharger les favoris après connexion
    this.loadFavorisForProducts();
  }

  isUserLoggedIn(): boolean {
    return this.tokenService.isAuthenticated();
  }

  getProductImageSrc(product: Product): string {
    if (product.image) {
      return `http://localhost:8080/images/${product.image}`;
    }
    return 'assets/img/default-product.jpg';
  }

  // Méthode helper pour vérifier si un produit est en cours de traitement
  getProcessingState(productId: number | undefined): boolean {
    if (!productId) return false;
    return this.isProcessingFavori.get(productId) || false;
  }

  onImageError(event: any): void {
    event.target.src = 'assets/img/default-product.jpg';
  }
}