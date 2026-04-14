import { Component, OnInit } from '@angular/core';
import { OrderService, OrderResponse } from '../../../services/order.service';
import { TokenService } from '../../../services/token.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-orders',
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.css']
})
export class OrdersComponent implements OnInit {
  orders: OrderResponse[] = [];
  filteredOrders: OrderResponse[] = [];
  loading = true;
  errorMessage = '';
  
  // Statistiques
  totalOrders = 0;
  pendingOrdersCount = 0;
  deliveredOrdersCount = 0;
  cancelledOrdersCount = 0;
  
  // Filtres
  searchTerm = '';
  selectedStatus = 'all';
  statuses = [
    { value: 'all', label: 'Toutes' },
    { value: 'en_attente', label: 'En attente' },
    { value: 'payée', label: 'Payée' },
    { value: 'expédiée', label: 'Expédiée' },
    { value: 'livrée', label: 'Livrée' },
    { value: 'annulée', label: 'Annulée' },
    { value: 'remboursée', label: 'Remboursée' }
  ];
  
  // Pagination
  currentPage = 1;
  itemsPerPage = 9; // 3 cartes par ligne × 3 lignes
  
  // Autorisations
  userRole = '';
  userRoles: string[] = [];
  canEdit = false;
  canDelete = false;
  canViewAll = false;
  isAdmin = false;
  isVendeur = false;
  isClient = false;

  // Détails expansion
  expandedOrders: Set<number> = new Set();

  constructor(
    private orderService: OrderService,
    private tokenService: TokenService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.checkPermissions();
    if (this.canViewAll) {
      this.loadOrders();
    }
  }

  // Vérifier les permissions selon le rôle
  private checkPermissions(): void {
    const tokenPayload = this.tokenService.getTokenPayload();
    console.log('Token payload:', tokenPayload);
    
    // Extraire le rôle
    this.userRole = this.tokenService.extractUserType();
    console.log('User role from token:', this.userRole);
    
    // Vérifier si c'est un tableau ou une chaîne
    if (tokenPayload && tokenPayload.roles) {
      if (Array.isArray(tokenPayload.roles)) {
        this.userRoles = tokenPayload.roles;
      } else {
        this.userRoles = [tokenPayload.roles];
      }
    } else if (tokenPayload && tokenPayload.authorities) {
      if (Array.isArray(tokenPayload.authorities)) {
        this.userRoles = tokenPayload.authorities;
      } else {
        this.userRoles = [tokenPayload.authorities];
      }
    } else {
      this.userRoles = [this.userRole];
    }
    
    console.log('User roles array:', this.userRoles);
    
    // Déterminer les rôles
    this.isAdmin = this.hasRole('ROLE_ADMIN') || this.hasRole('ADMIN');
    this.isVendeur = this.hasRole('ROLE_VENDEUR') || this.hasRole('VENDEUR');
    this.isClient = this.hasRole('ROLE_CLIENT') || this.hasRole('CLIENT');
    
    console.log('Role check - Admin:', this.isAdmin, 'Vendeur:', this.isVendeur, 'Client:', this.isClient);
    
    // Admin peut tout voir
    if (this.isAdmin) {
      this.canViewAll = true;
      this.canEdit = false; // Lecture seule
      this.canDelete = false; // Lecture seule
    }
    // Vendeur peut voir mais pas modifier
    else if (this.isVendeur) {
      this.canViewAll = true;
      this.canEdit = false; // Lecture seule
      this.canDelete = false; // Lecture seule
    }
    // Client ne devrait pas voir cette page
    else if (this.isClient) {
      this.canViewAll = false;
      // Rediriger vers la page client
      this.router.navigate(['/client-orders']);
    } else {
      // Non authentifié ou rôle inconnu
      this.canViewAll = false;
      this.router.navigate(['/login']);
    }
    
    console.log('Permissions - ViewAll:', this.canViewAll, 'Edit:', this.canEdit, 'Delete:', this.canDelete);
  }

  // Vérifier si l'utilisateur a un rôle spécifique
  private hasRole(role: string): boolean {
    return this.userRoles.some(r => r.includes(role));
  }

  // Charger toutes les commandes
  private loadOrders(): void {
    this.loading = true;
    this.errorMessage = '';
    
    console.log('Loading orders with token:', this.tokenService.getToken() ? 'Token present' : 'No token');
    
    this.orderService.getAllOrders().subscribe({
      next: (orders) => {
        this.orders = orders;
        this.calculateStatistics();
        this.applyFilters();
        this.loading = false;
        console.log(`Chargement de ${orders.length} commandes réussie`);
      },
      error: (error) => {
        console.error('Erreur lors du chargement des commandes:', error);
        this.errorMessage = 'Erreur lors du chargement des commandes. Veuillez réessayer.';
        this.loading = false;
        
        // Si erreur d'authentification
        if (error.status === 401 || error.status === 403) {
          this.errorMessage = 'Vous n\'êtes pas autorisé à voir cette page.';
          setTimeout(() => {
            this.tokenService.clearToken();
            this.router.navigate(['/login']);
          }, 3000);
        }
      }
    });
  }

  // Calculer les statistiques
  private calculateStatistics(): void {
    this.totalOrders = this.orders.length;
    this.pendingOrdersCount = this.orders.filter(o => o.status === 'en_attente').length;
    this.deliveredOrdersCount = this.orders.filter(o => o.status === 'livrée').length;
    this.cancelledOrdersCount = this.orders.filter(o => o.status === 'annulée').length;
  }

  // Appliquer les filtres
  applyFilters(): void {
    let filtered = [...this.orders];
    
    // Filtrer par statut
    if (this.selectedStatus !== 'all') {
      filtered = filtered.filter(order => order.status === this.selectedStatus);
    }
    
    // Filtrer par recherche
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase().trim();
      filtered = filtered.filter(order => 
        order.id.toString().includes(term) ||
        (order.city && order.city.toLowerCase().includes(term)) ||
        (order.neighborhood && order.neighborhood.toLowerCase().includes(term)) ||
        (order.post && order.post.toLowerCase().includes(term)) ||
        (order.clientId && order.clientId.toString().includes(term))
      );
    }
    
    this.filteredOrders = filtered;
    this.currentPage = 1; // Retour à la première page après filtrage
  }

  // Obtenir les commandes pour la page courante
  get paginatedOrders(): OrderResponse[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return this.filteredOrders.slice(startIndex, endIndex);
  }

  // Changer de page
  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      // Scroll to top when changing page
      window.scrollTo(0, 0);
    }
  }

  // Obtenir le nombre total de pages
  get totalPages(): number {
    return Math.ceil(this.filteredOrders.length / this.itemsPerPage);
  }

  // Obtenir les numéros de page à afficher
  get pageNumbers(): number[] {
    const pages = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(1, this.currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = startPage + maxPagesToShow - 1;
    
    if (endPage > this.totalPages) {
      endPage = this.totalPages;
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  // Obtenir le statut sous forme lisible
  getStatusLabel(status: string): string {
    const statusMap: {[key: string]: string} = {
      'en_attente': 'En attente',
      'payée': 'Payée',
      'expédiée': 'Expédiée',
      'livrée': 'Livrée',
      'annulée': 'Annulée',
      'remboursée': 'Remboursée'
    };
    
    return statusMap[status] || status;
  }

  // Obtenir la classe CSS pour le statut
  getStatusClass(status: string): string {
    const statusClassMap: {[key: string]: string} = {
      'en_attente': 'badge-warning',
      'payée': 'badge-info',
      'expédiée': 'badge-primary',
      'livrée': 'badge-success',
      'annulée': 'badge-danger',
      'remboursée': 'badge-secondary'
    };
    
    return statusClassMap[status] || 'badge-secondary';
  }

  // Obtenir la couleur de bordure selon le statut
  getBorderColor(status: string): string {
    const colorMap: {[key: string]: string} = {
      'en_attente': '#ffc107',
      'payée': '#0dcaf0',
      'expédiée': '#0d6efd',
      'livrée': '#198754',
      'annulée': '#dc3545',
      'remboursée': '#6c757d'
    };
    
    return colorMap[status] || '#6c757d';
  }

  // Basculer l'affichage des détails d'une commande
  toggleOrderDetails(orderId: number): void {
    if (this.expandedOrders.has(orderId)) {
      this.expandedOrders.delete(orderId);
    } else {
      this.expandedOrders.add(orderId);
    }
  }

  // Vérifier si une commande est expandue
  isOrderExpanded(orderId: number): boolean {
    return this.expandedOrders.has(orderId);
  }

  // Calculer le total des articles
  calculateItemsTotal(order: OrderResponse): number {
    if (order.totalAmount) {
      return order.totalAmount;
    }
    
    if (order.items && order.items.length > 0) {
      return order.items.reduce((total, item) => {
        const itemTotal = item.unitPrice * item.quantity;
        return total + itemTotal;
      }, 0);
    }
    
    return 0;
  }

  // Obtenir le nombre total d'articles
  getTotalItems(order: OrderResponse): number {
    if (order.items && order.items.length > 0) {
      return order.items.reduce((total, item) => total + item.quantity, 0);
    }
    return 0;
  }

  // Rafraîchir les commandes
  refreshOrders(): void {
    this.expandedOrders.clear();
    this.loadOrders();
  }

  // Exporter les commandes
  exportOrders(): void {
    const csvContent = this.convertToCSV(this.filteredOrders);
    this.downloadCSV(csvContent, `commandes_${new Date().toISOString().split('T')[0]}.csv`);
  }

  private convertToCSV(orders: OrderResponse[]): string {
    const headers = ['ID', 'Client ID', 'Ville', 'Quartier', 'Code Postal', 'Statut', 'Total', 'Nombre d\'articles'];
    const rows = orders.map(order => [
      order.id,
      order.clientId,
      order.city || '',
      order.neighborhood || '',
      order.post || '',
      this.getStatusLabel(order.status),
      this.calculateItemsTotal(order).toFixed(2),
      this.getTotalItems(order)
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  private downloadCSV(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  // Méthode utilitaire pour formater le texte
  formatText(text: string | undefined): string {
    return text || 'Non spécifié';
  }

  // Méthode pour obtenir le texte d'affichage de début
  getDisplayStart(): number {
    return (this.currentPage - 1) * this.itemsPerPage + 1;
  }

  // Méthode pour obtenir le texte d'affichage de fin
  getDisplayEnd(): number {
    return Math.min(this.currentPage * this.itemsPerPage, this.filteredOrders.length);
  }

  // Méthode pour obtenir le rôle affiché
  getDisplayRole(): string {
    if (this.isAdmin) {
      return 'administrateur';
    } else if (this.isVendeur) {
      return 'vendeur';
    } else if (this.isClient) {
      return 'client';
    }
    return 'utilisateur';
  }

  // Méthode pour obtenir les rôles sous forme lisible
  getDisplayRoles(): string {
    const readableRoles: string[] = [];
    
    if (this.isAdmin) readableRoles.push('Administrateur');
    if (this.isVendeur) readableRoles.push('Vendeur');
    if (this.isClient) readableRoles.push('Client');
    
    return readableRoles.join(', ') || 'Utilisateur';
  }

  // Déconnexion
  logout(): void {
    this.tokenService.clearToken();
    this.router.navigate(['/login']);
  }

  // Formater la date
  formatDate(dateString: string | undefined): string {
    if (!dateString) return 'Date non disponible';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  }

  // Obtenir l'icône selon le statut
  getStatusIcon(status: string): string {
    const iconMap: {[key: string]: string} = {
      'en_attente': 'bi-clock',
      'payée': 'bi-credit-card',
      'expédiée': 'bi-truck',
      'livrée': 'bi-check-circle',
      'annulée': 'bi-x-circle',
      'remboursée': 'bi-arrow-counterclockwise'
    };
    
    return iconMap[status] || 'bi-receipt';
  }
}