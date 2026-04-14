import { Component, HostListener, OnInit } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { UserService } from 'src/app/views/services/user.service';
import { TokenService } from 'src/app/views/services/token.service';

@Component({
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.css']
})
export class AdminLayoutComponent implements OnInit {
  isNavbarVisible = false;
  username: string = '';
  showLogoutModal: boolean = false;
  isLoggingOut: boolean = false;

  constructor(
    private router: Router,
    private tokenService: TokenService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.checkScreenSize();
    this.loadUser();
    this.checkAuthentication();
    
    // Écouter les clics en dehors du modal pour le fermer
    document.addEventListener('click', this.handleClickOutside.bind(this));
  }

  ngOnDestroy(): void {
    document.removeEventListener('click', this.handleClickOutside.bind(this));
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void {
    this.checkScreenSize();
  }

  toggleNavbar(): void {
    this.isNavbarVisible = !this.isNavbarVisible;
    this.updateBodyClass();
  }

  private checkScreenSize(): void {
    const isDesktop = window.innerWidth >= 768;
    if (isDesktop) {
      this.isNavbarVisible = true;
      document.body.classList.add('body-pd');
    } else {
      this.isNavbarVisible = false;
      document.body.classList.remove('body-pd');
    }
  }

  private updateBodyClass(): void {
    if (this.isNavbarVisible) {
      document.body.classList.add('body-pd');
    } else {
      document.body.classList.remove('body-pd');
    }
  }

  loadUser(): void {
    if (this.tokenService.isAuthenticated()) {
      this.username = this.tokenService.extractUsername();
      console.log('Utilisateur connecté:', this.username);
    } else {
      this.username = '';
      console.log('Aucun utilisateur connecté');
    }
  }

  checkAuthentication(): void {
    const isAuthenticated = this.tokenService.isAuthenticated();
    console.log('Authentifié:', isAuthenticated);
    
    if (!isAuthenticated) {
      this.router.navigate(['/admin/login']);
    }
  }

  // CORRECTION PRINCIPALE : Méthode logout simplifiée
// CORRECTION : Ajouter le paramètre event
logout(event?: MouseEvent): void {
    console.log('🖱️ Bouton de déconnexion cliqué');
    this.showLogoutModal = true;
    
    // Empêcher la propagation pour éviter de fermer immédiatement
    if (event) {
        event.stopPropagation();
    }
}

  // Fermer le modal si on clique en dehors
// CORRECTION dans handleClickOutside :
handleClickOutside(event: MouseEvent): void {
    const modal = document.querySelector('.logout-modal');
    const modalContent = document.querySelector('.logout-modal-content');
    
    if (this.showLogoutModal && modal && modalContent) {
        const isClickInsideModal = modalContent.contains(event.target as Node);
        // CORRECTION : Chercher aussi les boutons avec btn-danger
        const isClickOnLogoutButton = (event.target as HTMLElement).closest('.logout-btn, .btn-danger');
        
        if (!isClickInsideModal && !isClickOnLogoutButton) {
            this.cancelLogout();
        }
    }
}

  confirmLogout(): void {
    console.log('🚪 Confirmation de déconnexion');
    this.showLogoutModal = false;
    this.isLoggingOut = true;
    
    // 1. Supprimer le token et données d'authentification
    this.tokenService.clearToken();
    
    // 2. Nettoyer le localStorage de manière exhaustive
    const authKeys = [
      'auth_token',
      'token',
      'user_data',
      'user_role',
      'username',
      'email',
      'userType',
      'access_token',
      'refresh_token',
      'jwt_token',
      'currentUser'
    ];
    
    authKeys.forEach(key => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
    
    // 3. Nettoyer les données de session spécifiques
    localStorage.removeItem('cart');
    localStorage.removeItem('cartItems');
    localStorage.removeItem('pendingOrder');
    localStorage.removeItem('selectedItems');
    
    // 4. Vider complètement si nécessaire
    localStorage.clear();
    sessionStorage.clear();
    
    console.log('✅ Toutes les données ont été supprimées');
    
    // 5. Réinitialiser l'interface
    this.username = '';
    
    // 6. Rediriger immédiatement
    setTimeout(() => {
      console.log('🔀 Redirection vers /vendor/login');
      this.router.navigate(['/admin/login']).then(success => {
        if (success) {
          console.log('✅ Redirection réussie');
          // Forcer un rechargement complet pour nettoyer l'état
          window.location.href = '/admin/login';
        }
      }).catch(error => {
        console.error('❌ Erreur de redirection:', error);
        window.location.href = '/admin/login';
      });
    }, 300);
  }

  cancelLogout(): void {
    console.log('❌ Déconnexion annulée');
    this.showLogoutModal = false;
  }

  // Méthode de débogage
  debugToken(): void {
    this.tokenService.debugToken();
  }
}