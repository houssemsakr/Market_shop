import { Component, OnInit, ViewChild, NgZone, HostListener, ElementRef, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';

import { CategoryService, Category } from 'src/app/views/services/category.service';
import { NotificationService, Notification as AppNotification } from '../../views/services/notification.service';
import { TokenService } from '../../views/services/token.service';
import { UserService } from '../../views/services/user.service';
import { CartService } from '../../views/services/cart.service'; // Importez le CartService

// Import des icônes FontAwesome
import { 
  faCartShopping, 
  faBell, 
  faBellSlash, 
  faSpinner, 
  faCheckDouble,
  faReceipt,
  faCircle,
  faList,
  faUser,
  faSignOutAlt,
  faSignInAlt,
  faUserPlus,
  faShoppingCart,
  faCreditCard,
  faTag,
  faCog,
  faComment,
  faExclamationCircle,
  faInfoCircle,
  faSearch
} from '@fortawesome/free-solid-svg-icons';

import { LoginComponent } from 'src/app/views/home/login/login/login.component';
import { SignupComponent } from 'src/app/views/home/signup/signup/signup.component';

@Component({
  selector: 'app-home-layout',
  templateUrl: './home-layout.component.html',
  styleUrls: ['./home-layout.component.css']
})
export class HomeLayoutComponent implements OnInit, OnDestroy {
  // Icônes FontAwesome
  faCartShopping = faCartShopping;
  faBell = faBell;
  faBellSlash = faBellSlash;
  faSpinner = faSpinner;
  faCheckDouble = faCheckDouble;
  faReceipt = faReceipt;
  faCircle = faCircle;
  faList = faList;
  faUser = faUser;
  faSignOutAlt = faSignOutAlt;
  faSignInAlt = faSignInAlt;
  faUserPlus = faUserPlus;
  faShoppingCart = faShoppingCart;
  faCreditCard = faCreditCard;
  faTag = faTag;
  faCog = faCog;
  faComment = faComment;
  faExclamationCircle = faExclamationCircle;
  faInfoCircle = faInfoCircle;
  faSearch = faSearch;
  
  @ViewChild('loginModal') loginModal!: LoginComponent;
  @ViewChild('signupModal') signupModal!: SignupComponent;
  @ViewChild('notificationDropdown') notificationDropdown!: ElementRef;
  @ViewChild('searchInput') searchInput!: ElementRef;
  
  categories: Category[] = [];

  // Authentification
  isLoggedIn: boolean = false;
  fullName: string = ''; // Changé de userName à fullName
  profileImage: string = 'assets/default-user.png';

  // Panier
  cartItemCount: number = 0;
  
  // Notifications
  notifications: AppNotification[] = [];
  unreadCount: number = 0;
  loadingNotifications: boolean = false;
  showNotifications: boolean = false;

  // Recherche
  searchTerm: string = '';

  private apiUrl = 'http://localhost:8080';
  private notificationPollingInterval: any;
  private cartSubscription: Subscription = new Subscription();

  constructor(
    private router: Router,
    private categoryService: CategoryService,
    private tokenService: TokenService,
    private notificationService: NotificationService,
    private userService: UserService,
    private cartService: CartService, // Ajoutez le CartService
    private http: HttpClient,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.checkAndUpdateLoginStatus();
    
    // S'abonner aux changements du panier
    this.subscribeToCartChanges();
    
    // Écouter les changements de localStorage entre les onglets
    window.addEventListener('storage', (event) => {
      if (event.key === 'auth_token') {
        this.ngZone.run(() => {
          this.checkAndUpdateLoginStatus();
        });
      }
    });

    // Debug: afficher le contenu du token
    setTimeout(() => {
      if (this.isLoggedIn) {
        this.debugToken();
        this.startNotificationPolling();
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.notificationPollingInterval) {
      clearInterval(this.notificationPollingInterval);
    }
    
    // Nettoyer la subscription du panier
    if (this.cartSubscription) {
      this.cartSubscription.unsubscribe();
    }
  }

  /** S'abonner aux changements du panier */
  subscribeToCartChanges(): void {
    this.cartSubscription = this.cartService.cart$.subscribe(cart => {
      console.log('🛒 Panier mis à jour, nombre d\'articles:', cart.itemCount);
      this.cartItemCount = cart.itemCount;
    });
    
    // Initialiser avec la valeur actuelle
    const currentCart = this.cartService.getCart();
    this.cartItemCount = currentCart.itemCount;
  }

  /** Charger les catégories */
  loadCategories(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (data) => {
        this.categories = data;
      },
      error: (err) => {
        console.error('❌ Erreur chargement catégories', err);
      }
    });
  }

  /** Vérifier et mettre à jour le statut de connexion */
  checkAndUpdateLoginStatus(): void {
    this.isLoggedIn = this.tokenService.isAuthenticated();
    
    if (this.isLoggedIn) {
      console.log('✅ Utilisateur connecté');
      
      const tokenInfo = this.tokenService.getUserInfo();
      console.log('🔍 Informations du token JWT:', tokenInfo);
      
      // Essayer d'abord de récupérer le fullName depuis le token
      if (tokenInfo && tokenInfo.fullName) {
        this.fullName = tokenInfo.fullName;
        console.log('✅ FullName extrait du JWT:', this.fullName);
        
        localStorage.setItem('current_user', JSON.stringify({
          fullName: this.fullName,
          email: tokenInfo.email,
          userId: tokenInfo.userId
        }));
        
      } else if (tokenInfo && tokenInfo.username) {
        // Fallback: utiliser username si fullName n'existe pas
        this.fullName = tokenInfo.username;
        console.log('✅ Username utilisé comme fullName:', this.fullName);
      } else {
        // Si pas dans le token, récupérer depuis l'API
        this.loadUserFullNameFromAPI();
      }
      
      // Charger les notifications après connexion
      this.loadNotifications();
      this.loadUnreadCount();
      this.startNotificationPolling();
    } else {
      console.log('❌ Utilisateur non connecté');
      this.fullName = '';
      this.notifications = [];
      this.unreadCount = 0;
      this.stopNotificationPolling();
    }
  }

  /** Récupérer le fullName depuis l'API */
  loadUserFullNameFromAPI(): void {
    const email = this.tokenService.extractEmail();
    if (!email) {
      this.fullName = 'User';
      return;
    }
    
    console.log('📡 Récupération du fullName depuis l\'API avec email:', email);
    
    this.userService.getUserByEmail(email).subscribe({
      next: (userData) => {
        console.log('📦 Données utilisateur de l\'API:', userData);
        
        if (userData && typeof userData === 'object') {
          // Chercher le fullName dans différentes propriétés
          const possibleFullNameFields = ['fullName', 'fullname', 'name', 'displayName', 'userName', 'username'];
          
          for (const field of possibleFullNameFields) {
            if (userData[field] && userData[field].trim() !== '') {
              this.fullName = userData[field];
              console.log(`✅ FullName trouvé dans "${field}":`, this.fullName);
              
              // Stocker en localStorage pour usage futur
              localStorage.setItem('current_user', JSON.stringify({
                fullName: this.fullName,
                email: userData.email || email,
                userId: userData.id
              }));
              return;
            }
          }
          
          // Si aucun fullName trouvé, formater l'email
          this.fullName = this.formatEmailForDisplay(email);
        } else if (typeof userData === 'string') {
          // Si l'API retourne directement une string
          this.fullName = userData;
        } else {
          // Fallback: formater l'email
          this.fullName = this.formatEmailForDisplay(email);
        }
        
        console.log('✅ FullName déterminé:', this.fullName);
      },
      error: (err) => {
        console.error('❌ Erreur API pour récupérer fullName:', err);
        // Fallback: extraire depuis l'email
        const email = this.tokenService.extractEmail();
        if (email) {
          this.fullName = this.extractFullNameFromEmail(email);
          console.log('✅ FullName extrait de l\'email:', this.fullName);
        } else {
          this.fullName = 'User';
        }
      }
    });
  }

  /** Formater l'email pour l'affichage */
  formatEmailForDisplay(email: string): string {
    if (!email) return 'User';
    
    // Prendre la partie avant @
    const namePart = email.split('@')[0];
    
    // Remplacer les points, tirets, underscores par des espaces
    let displayName = namePart.replace(/[._-]/g, ' ');
    
    // Capitaliser chaque mot
    displayName = displayName.split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
    
    return displayName || 'User';
  }

  /** Extraire un nom complet depuis l'email (méthode améliorée) */
  extractFullNameFromEmail(email: string): string {
    if (!email) return 'User';
    
    console.log('🔍 Extraction fullName depuis email:', email);
    
    // Pattern pour "Jean.Dupont@gmail.com" -> "Jean Dupont"
    const namePattern = /^([a-zA-Z]+)[._-]([a-zA-Z]+)@/i;
    const nameMatch = email.match(namePattern);
    
    if (nameMatch) {
      const firstName = nameMatch[1];
      const lastName = nameMatch[2];
      const formattedFirstName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
      const formattedLastName = lastName.charAt(0).toUpperCase() + lastName.slice(1).toLowerCase();
      return `${formattedFirstName} ${formattedLastName}`;
    }
    
    // Pattern pour "JeanDupont@gmail.com" -> "Jean Dupont"
    const camelPattern = /^([a-z]+)([A-Z][a-z]+)@/i;
    const camelMatch = email.match(camelPattern);
    
    if (camelMatch) {
      const firstName = camelMatch[1];
      const lastName = camelMatch[2];
      const formattedFirstName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
      const formattedLastName = lastName.charAt(0).toUpperCase() + lastName.slice(1).toLowerCase();
      return `${formattedFirstName} ${formattedLastName}`;
    }
    
    // Pattern pour "client93@gmail.com" -> "Client 93"
    const clientPattern = /^([a-zA-Z]+)(\d+)@/i;
    const clientMatch = email.match(clientPattern);
    
    if (clientMatch) {
      const prefix = clientMatch[1]; // "client"
      const number = clientMatch[2]; // "93"
      const formatted = prefix.charAt(0).toUpperCase() + prefix.slice(1).toLowerCase();
      return `${formatted} ${number}`;
    }
    
    // Pattern simple "jean@gmail.com" -> "Jean"
    const simplePattern = /^([a-zA-Z]+)@/i;
    const simpleMatch = email.match(simplePattern);
    
    if (simpleMatch) {
      const name = simpleMatch[1];
      return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    }
    
    // Fallback: prendre la partie avant @ et formater
    return this.formatEmailForDisplay(email);
  }

  /** Méthode de debug pour examiner le token JWT */
  debugToken(): void {
    const token = this.tokenService.getToken();
    if (token) {
      console.log('🔍 === DEBUG TOKEN JWT ===');
      
      const parts = token.split('.');
      if (parts.length === 3) {
        try {
          const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
          const payloadJson = decodeURIComponent(
            atob(base64)
              .split('')
              .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
              .join('')
          );
          
          const payload = JSON.parse(payloadJson);
          console.log('🔍 Payload du JWT:', payload);
          console.log('🔍 fullName dans payload:', payload.fullName);
          console.log('🔍 username dans payload:', payload.username);
          console.log('🔍 email dans payload:', payload.email || payload.sub);
          
        } catch (e) {
          console.error('❌ Erreur décodage JWT:', e);
        }
      }
      console.log('🔍 === FIN DEBUG ===');
    }
  }

  /** Vérifier si la route est active */
  isActive(path: string): boolean {
    return this.router.url === path;
  }

  /** Recherche de produits */
  onSearch(searchTerm: string): void {
    console.log('🔍 Recherche de produits avec terme:', searchTerm);
    
    if (!searchTerm || searchTerm.trim() === '') {
      // Si la recherche est vide, rediriger vers la page d'accueil normale
      this.router.navigate(['/']);
      return;
    }
    
    // Encoder le terme de recherche pour l'URL
    const encodedTerm = encodeURIComponent(searchTerm.trim());
    
    // Rediriger vers la homepage avec un paramètre de recherche
    this.router.navigate(['/'], { 
      queryParams: { 
        search: encodedTerm 
      } 
    });
    
    // Réinitialiser le champ de recherche
    this.searchTerm = '';
  }

  /** Ouvrir le modal de login */
  openLoginModal(): void {
    if (this.loginModal) {
      this.loginModal.openModal();
    }
  }

  /** Ouvrir le modal de signup */
  openSignupModal(): void {
    if (this.signupModal) {
      this.signupModal.openModal();
    }
  }

  /** Fermer le modal de login */
  closeLoginModal(): void {
    if (this.loginModal) {
      this.loginModal.closeModal();
    }
  }

  /** Fermer le modal de signup */
  closeSignupModal(): void {
    if (this.signupModal) {
      this.signupModal.closeModal();
    }
  }

  /** Gestion de la connexion réussie */
  onLoginSuccess(): void {
    setTimeout(() => {
      this.checkAndUpdateLoginStatus();
      this.debugToken();
      this.loadNotifications();
      this.loadUnreadCount();
      this.startNotificationPolling();
      
      // Rafraîchir le compteur du panier après connexion
      const currentCart = this.cartService.getCart();
      this.cartItemCount = currentCart.itemCount;
    }, 300);
    this.closeLoginModal();
  }

  /** Basculer vers l'inscription */
  onSwitchToSignup(): void {
    this.closeLoginModal();
    this.openSignupModal();
  }

  /** Basculer vers la connexion */
  onSwitchToLogin(): void {
    this.closeSignupModal();
    this.openLoginModal();
  }

  /** Déconnexion complète */
  logout(): void {
    this.tokenService.clearSession();
    
    this.isLoggedIn = false;
    this.fullName = '';
    this.profileImage = 'assets/default-user.png';
    this.notifications = [];
    this.unreadCount = 0;
    this.showNotifications = false;
    
    // Réinitialiser le compteur du panier
    this.cartItemCount = 0;
    
    this.stopNotificationPolling();
    
    this.router.navigate(['/']);
    
    console.log('✅ Déconnexion réussie');
  }

  // ============================================
  // GESTION DES NOTIFICATIONS
  // ============================================

  /** Charger les notifications */
  loadNotifications(): void {
    if (!this.isLoggedIn) return;
    
    this.loadingNotifications = true;
    this.notificationService.getUserNotifications().subscribe({
      next: (notifications) => {
        this.notifications = notifications
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 10); // Limiter à 10 notifications
        
        console.log('📨 Notifications chargées:', this.notifications.length);
        this.loadingNotifications = false;
      },
      error: (error) => {
        console.error('❌ Erreur chargement notifications:', error);
        this.loadingNotifications = false;
        this.notifications = [];
      }
    });
  }

  /** Charger le nombre de notifications non lues */
  loadUnreadCount(): void {
    if (!this.isLoggedIn) return;
    
    this.notificationService.getUnreadCount().subscribe({
      next: (response) => {
        this.unreadCount = response.count;
        console.log('🔢 Nombre de notifications non lues:', this.unreadCount);
      },
      error: (error) => {
        console.error('❌ Erreur chargement nombre notifications non lues:', error);
        this.unreadCount = 0;
      }
    });
  }

  /** Basculer l'affichage des notifications */
  toggleNotifications(): void {
    if (!this.isLoggedIn) return;
    
    this.showNotifications = !this.showNotifications;
    
    if (this.showNotifications) {
      this.loadNotifications();
      this.loadUnreadCount();
    }
  }

  /** Fermer le dropdown des notifications */
  @HostListener('document:click', ['$event'])
  closeNotifications(event: MouseEvent): void {
    if (!this.showNotifications) return;
    
    const target = event.target as HTMLElement;
    const dropdown = this.notificationDropdown?.nativeElement;
    
    if (dropdown && !dropdown.contains(target)) {
      this.showNotifications = false;
    }
  }

  /** Gestion du clic sur une notification */
  onNotificationClick(notification: AppNotification): void {
    // Marquer comme lu
    if (!notification.isRead) {
      this.notificationService.markAsRead(notification.id).subscribe({
        next: (updatedNotif) => {
          // Mettre à jour localement
          const index = this.notifications.findIndex(n => n.id === notification.id);
          if (index !== -1) {
            this.notifications[index].isRead = true;
          }
          
          // Mettre à jour le compteur
          if (this.unreadCount > 0) {
            this.unreadCount--;
          }
          
          // Suivre le lien si disponible
          if (notification.link) {
            this.router.navigateByUrl(notification.link);
            this.showNotifications = false;
          }
        },
        error: (error) => {
          console.error('❌ Erreur marquage comme lu:', error);
        }
      });
    } else if (notification.link) {
      // Si déjà lu, juste suivre le lien
      this.router.navigateByUrl(notification.link);
      this.showNotifications = false;
    }
  }

  /** Marquer toutes les notifications comme lues */
  markAllAsRead(): void {
    if (this.notifications.length === 0 || this.unreadCount === 0) return;
    
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        console.log('✅ Toutes les notifications marquées comme lues');
        
        // Mettre à jour localement
        this.notifications.forEach(notif => notif.isRead = true);
        this.unreadCount = 0;
      },
      error: (error) => {
        console.error('❌ Erreur marquage toutes comme lues:', error);
      }
    });
  }

  /** Voir toutes les notifications (page dédiée) */
  viewAllNotifications(): void {
    this.router.navigate(['/notifications']);
    this.showNotifications = false;
  }

  /** Démarrer le polling des notifications */
  startNotificationPolling(): void {
    // Polling toutes les 30 secondes
    this.notificationPollingInterval = setInterval(() => {
      if (this.isLoggedIn) {
        this.loadUnreadCount();
      }
    }, 30000);
  }

  /** Arrêter le polling des notifications */
  stopNotificationPolling(): void {
    if (this.notificationPollingInterval) {
      clearInterval(this.notificationPollingInterval);
      this.notificationPollingInterval = null;
    }
  }

  /** Formater la date */
  formatDate(dateString: string): string {
    return this.notificationService.formatDate(dateString);
  }

  /** Obtenir l'icône FontAwesome pour un type de notification */
  getNotificationIcon(type: string): any {
    const iconMap: { [key: string]: any } = {
      'ORDER': this.faShoppingCart,
      'PAYMENT': this.faCreditCard,
      'PROMOTION': this.faTag,
      'SYSTEM': this.faCog,
      'COMMENT': this.faComment,
      'ALERT': this.faExclamationCircle,
      'INFO': this.faInfoCircle,
      'DEFAULT': this.faBell
    };
    return iconMap[type] || iconMap['DEFAULT'];
  }

  /** Obtenir la couleur pour un type de notification */
  getNotificationColor(type: string): string {
    const colors: { [key: string]: string } = {
      'ORDER': 'primary',
      'PAYMENT': 'success',
      'PROMOTION': 'warning',
      'SYSTEM': 'info',
      'COMMENT': 'secondary',
      'ALERT': 'danger',
      'INFO': 'dark',
      'DEFAULT': 'dark'
    };
    return colors[type] || colors['DEFAULT'];
  }

  /** Obtenir le nom affiché pour un type de notification */
  getTypeDisplayName(type: string): string {
    const typeNames: { [key: string]: string } = {
      'ORDER': 'Commande',
      'PAYMENT': 'Paiement',
      'PROMOTION': 'Promotion',
      'SYSTEM': 'Système',
      'COMMENT': 'Commentaire',
      'ALERT': 'Alerte',
      'INFO': 'Information',
      'DEFAULT': 'Notification'
    };
    return typeNames[type] || typeNames['DEFAULT'];
  }
}