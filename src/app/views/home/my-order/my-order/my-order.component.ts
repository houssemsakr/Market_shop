import { Component, OnInit } from '@angular/core';
import { OrderService, OrderResponse } from '../../../services/order.service';
import { TokenService } from '../../../services/token.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-my-order',
  templateUrl: './my-order.component.html',
  styleUrls: ['./my-order.component.css']
})
export class MyOrderComponent implements OnInit {
  orders: OrderResponse[] = [];
  loading = false;
  error = '';
  statusFilter: string = 'all';
  currentPage = 1;
  itemsPerPage = 10;
  totalOrders = 0;

  // Statistiques calculées
  deliveredOrdersCount = 0;
  pendingOrdersCount = 0;
  totalAmountAllOrders = 0;

  // Traductions des statuts
  statusTranslations: { [key: string]: string } = {
    'en_attente': 'En attente',
    'payée': 'Payée',
    'expédiée': 'Expédiée',
    'livrée': 'Livrée',
    'annulée': 'Annulée',
    'remboursée': 'Remboursée'
  };

  constructor(
    private orderService: OrderService,
    private tokenService: TokenService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  async loadOrders(): Promise<void> {
    this.loading = true;
    this.error = '';

    // Vérifier si l'utilisateur est connecté
    if (!this.tokenService.isAuthenticated()) {
      this.error = 'Veuillez vous connecter pour voir vos commandes.';
      this.loading = false;
      return;
    }

    try {
      // Récupérer l'ID client
      const clientId = await this.tokenService.getValidClientId();
      
      if (!clientId) {
        this.error = 'Impossible de récupérer vos informations. Veuillez vous reconnecter.';
        this.loading = false;
        return;
      }

      // Charger les commandes
      this.orderService.getOrdersByClientFiltered(clientId).subscribe({
        next: (orders) => {
          this.orders = orders.sort((a, b) => {
            // Trier par date décroissante (si disponible) ou par ID
            const dateA = a.orderDate ? new Date(a.orderDate).getTime() : 0;
            const dateB = b.orderDate ? new Date(b.orderDate).getTime() : 0;
            if (dateA && dateB) return dateB - dateA;
            return b.id - a.id;
          });
          this.totalOrders = this.orders.length;
          
          // Calculer les statistiques
          this.calculateStatistics();
          
          this.loading = false;
          console.log('Orders loaded:', this.orders.length);
        },
        error: (err) => {
          console.error('Error loading orders:', err);
          this.error = 'Erreur lors du chargement de vos commandes. Veuillez réessayer.';
          this.loading = false;
        }
      });
    } catch (error) {
      console.error('Error getting client ID:', error);
      this.error = 'Erreur lors de la récupération de vos informations.';
      this.loading = false;
    }
  }

  // Calculer les statistiques
  private calculateStatistics(): void {
    this.deliveredOrdersCount = this.orders.filter(order => order.status === 'livrée').length;
    this.pendingOrdersCount = this.orders.filter(order => order.status === 'en_attente').length;
    this.totalAmountAllOrders = this.orders.reduce((total, order) => total + this.calculateTotal(order), 0);
  }

  // Filtrer les commandes par statut
  get filteredOrders(): OrderResponse[] {
    if (this.statusFilter === 'all') {
      return this.orders;
    }
    return this.orders.filter(order => order.status === this.statusFilter);
  }

  // Obtenir les commandes pour la page actuelle
  get paginatedOrders(): OrderResponse[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    const filtered = this.filteredOrders;
    
    // Utiliser Math.min de manière sécurisée
    const actualEndIndex = Math.min(endIndex, filtered.length);
    
    return filtered.slice(startIndex, actualEndIndex);
  }

  // Méthode utilitaire pour Math.min
  min(a: number, b: number): number {
    return Math.min(a, b);
  }

  // Obtenir l'index de fin pour l'affichage
  get displayEndIndex(): number {
    return this.min(this.currentPage * this.itemsPerPage, this.filteredOrders.length);
  }

  // Obtenir l'index de début pour l'affichage
  get displayStartIndex(): number {
    return (this.currentPage - 1) * this.itemsPerPage + 1;
  }

  // Changer de page
  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  // Nombre total de pages
  get totalPages(): number {
    return Math.ceil(this.filteredOrders.length / this.itemsPerPage);
  }

  // Pages à afficher
  get pages(): number[] {
    const pages: number[] = [];
    const total = this.totalPages;
    
    if (total <= 5) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      if (this.currentPage <= 3) {
        pages.push(1, 2, 3, 4, 5);
      } else if (this.currentPage >= total - 2) {
        for (let i = total - 4; i <= total; i++) pages.push(i);
      } else {
        for (let i = this.currentPage - 2; i <= this.currentPage + 2; i++) pages.push(i);
      }
    }
    
    return pages;
  }

  // Traduire le statut
  translateStatus(status: string): string {
    return this.statusTranslations[status] || status;
  }

  // Obtenir la classe CSS pour le statut
  getStatusClass(status: string): string {
    switch (status) {
      case 'en_attente':
        return 'badge bg-warning';
      case 'payée':
        return 'badge bg-info';
      case 'expédiée':
        return 'badge bg-primary';
      case 'livrée':
        return 'badge bg-success';
      case 'annulée':
        return 'badge bg-danger';
      case 'remboursée':
        return 'badge bg-secondary';
      default:
        return 'badge bg-light text-dark';
    }
  }

  // Formater la date
  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    return this.orderService.formatOrderDate(dateString);
  }

  // Calculer le total d'une commande
  calculateTotal(order: OrderResponse): number {
    return this.orderService.calculateTotal(order);
  }

  // Voir les détails d'une commande
// Voir les détails d'une commande
viewOrderDetails(orderId: number): void {
  this.router.navigate(['/order-confirmation', orderId]);
}

  // Annuler une commande (si en attente)
  cancelOrder(order: OrderResponse): void {
    if (order.status !== 'en_attente') {
      alert('Cette commande ne peut pas être annulée.');
      return;
    }

    if (confirm('Êtes-vous sûr de vouloir annuler cette commande ?')) {
      this.orderService.updateOrderStatus(order.id, 'annulée').subscribe({
        next: () => {
          alert('Commande annulée avec succès.');
          this.loadOrders();
        },
        error: (err) => {
          console.error('Error cancelling order:', err);
          alert('Erreur lors de l\'annulation de la commande.');
        }
      });
    }
  }

  // Rafraîchir les commandes
  refreshOrders(): void {
    this.loadOrders();
  }

  // Exporter les commandes
  exportOrders(): void {
    // Simple export CSV
    const csvContent = this.convertToCSV(this.orders);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mes_commandes_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  private convertToCSV(orders: OrderResponse[]): string {
    const headers = ['ID', 'Date', 'Statut', 'Ville', 'Montant', 'Nombre d\'articles'];
    const rows = orders.map(order => [
      order.id,
      order.orderDate || 'N/A',
      this.translateStatus(order.status),
      order.city || 'N/A',
      this.calculateTotal(order).toFixed(2) + ' €',
      order.items?.length || 0
    ].join(','));

    return [headers.join(','), ...rows].join('\n');
  }

  // Filtrer les statuts
  get availableStatuses(): string[] {
    const allStatuses = ['all', 'en_attente', 'payée', 'expédiée', 'livrée', 'annulée', 'remboursée'];
    return allStatuses;
  }

  // Obtenir le texte pour le filtre
  getStatusFilterText(status: string): string {
    if (status === 'all') return 'Toutes les commandes';
    return this.translateStatus(status);
  }
}