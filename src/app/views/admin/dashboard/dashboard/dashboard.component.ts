import { Component, OnInit } from '@angular/core';
import { NotificationService, Notification } from '../../../services/notification.service';
import { TokenService } from '../../../services/token.service';
import { UserService } from '../../../services/user.service';
import { ProductsService } from '../../../services/products.service';
import { CategoryService } from '../../../services/category.service';
import { OrderService } from '../../../services/order.service';
import { ClientService } from '../../../services/client.service';
import { VendeurService } from '../../../services/vendeur.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  notifications: Notification[] = [];
  unreadCount: number = 0;
  loading: boolean = true;
  statsLoading: boolean = true;
  errorMessage: string = '';
  activeFilter: string = 'all';
  
  // Statistiques
  totalUsers: number = 0;
  totalProducts: number = 0;
  totalCategories: number = 0;
  totalOrders: number = 0;
  totalClients: number = 0;
  totalVendeurs: number = 0;
  pendingOrders: number = 0;

  constructor(
    private notificationService: NotificationService,
    private tokenService: TokenService,
    private userService: UserService,
    private productsService: ProductsService,
    private categoryService: CategoryService,
    private orderService: OrderService,
    private clientService: ClientService,
    private vendeurService: VendeurService
  ) {}

  ngOnInit(): void {
    console.log('🏠 DashboardComponent initialisé');
    this.loadDashboardData();
    this.loadNotifications();
    this.loadUnreadCount();
  }

  loadDashboardData(): void {
    this.statsLoading = true;
    
    // Charger toutes les statistiques
    this.loadUsers();
    this.loadProducts();
    this.loadCategories();
    this.loadOrders();
    this.loadClients();
    this.loadVendeurs();
  }

  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        this.totalUsers = users.length;
        this.checkAllStatsLoaded();
      },
      error: (error) => {
        console.error('Erreur lors du chargement des utilisateurs:', error);
        this.checkAllStatsLoaded();
      }
    });
  }

  loadProducts(): void {
    this.productsService.getAllProducts().subscribe({
      next: (products) => {
        this.totalProducts = products.length;
        this.checkAllStatsLoaded();
      },
      error: (error) => {
        console.error('Erreur lors du chargement des produits:', error);
        this.checkAllStatsLoaded();
      }
    });
  }

  loadCategories(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (categories) => {
        this.totalCategories = categories.length;
        this.checkAllStatsLoaded();
      },
      error: (error) => {
        console.error('Erreur lors du chargement des catégories:', error);
        this.checkAllStatsLoaded();
      }
    });
  }

  loadOrders(): void {
    this.orderService.getAllOrders().subscribe({
      next: (orders) => {
        this.totalOrders = orders.length;
        this.pendingOrders = orders.filter(
          order => order.status === 'en_attente' || order.status === 'pending'
        ).length;
        this.checkAllStatsLoaded();
      },
      error: (error) => {
        console.error('Erreur lors du chargement des commandes:', error);
        this.checkAllStatsLoaded();
      }
    });
  }

  loadClients(): void {
    this.clientService.getAllClients().subscribe({
      next: (clients) => {
        this.totalClients = clients.length;
        this.checkAllStatsLoaded();
      },
      error: (error) => {
        console.error('Erreur lors du chargement des clients:', error);
        this.checkAllStatsLoaded();
      }
    });
  }

  loadVendeurs(): void {
    this.vendeurService.getAllVendeurs().subscribe({
      next: (vendeurs) => {
        this.totalVendeurs = vendeurs.length;
        this.checkAllStatsLoaded();
      },
      error: (error) => {
        console.error('Erreur lors du chargement des vendeurs:', error);
        this.checkAllStatsLoaded();
      }
    });
  }

  private checkAllStatsLoaded(): void {
    // Simple compteur pour vérifier si toutes les requêtes sont terminées
    if (this.statsLoading) {
      setTimeout(() => {
        this.statsLoading = false;
      }, 500);
    }
  }

  // Notification methods
  loadNotifications(): void {
    this.loading = true;
    this.notificationService.getUserNotifications().subscribe({
      next: (data) => {
        this.notifications = data;
        console.log('📦 Notifications chargées:', this.notifications);
        this.loading = false;
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement des notifications:', error);
        this.errorMessage = 'Impossible de charger les notifications';
        this.loading = false;
      }
    });
  }

  loadUnreadCount(): void {
    this.notificationService.getUnreadCount().subscribe({
      next: (data) => {
        this.unreadCount = data.count;
        console.log('🔢 Nombre de notifications non lues:', this.unreadCount);
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement du compteur:', error);
      }
    });
  }

  markAsRead(notification: Notification): void {
    if (!notification.isRead) {
      this.notificationService.markAsRead(notification.id).subscribe({
        next: (updatedNotification) => {
          notification.isRead = true;
          notification.status = 'READ';
          this.unreadCount = Math.max(0, this.unreadCount - 1);
          console.log('✅ Notification marquée comme lue:', notification.id);
        },
        error: (error) => {
          console.error('❌ Erreur lors du marquage comme lu:', error);
        }
      });
    }
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.forEach(notification => {
          notification.isRead = true;
          notification.status = 'READ';
        });
        this.unreadCount = 0;
        console.log('✅ Toutes les notifications marquées comme lues');
      },
      error: (error) => {
        console.error('❌ Erreur lors du marquage de toutes comme lues:', error);
      }
    });
  }

  deleteNotification(id: number, event: Event): void {
    event.stopPropagation();
    
    if (confirm('Voulez-vous vraiment supprimer cette notification ?')) {
      this.notificationService.deleteNotification(id).subscribe({
        next: () => {
          this.notifications = this.notifications.filter(n => n.id !== id);
          
          const deletedNotification = this.notifications.find(n => n.id === id);
          if (deletedNotification && !deletedNotification.isRead) {
            this.unreadCount = Math.max(0, this.unreadCount - 1);
          }
          console.log('🗑️ Notification supprimée:', id);
        },
        error: (error) => {
          console.error('❌ Erreur lors de la suppression:', error);
          alert('Erreur lors de la suppression de la notification');
        }
      });
    }
  }

  filterNotifications(filter: string): void {
    this.activeFilter = filter;
    console.log('🔍 Filtre appliqué:', filter);
  }

  get filteredNotifications(): Notification[] {
    switch (this.activeFilter) {
      case 'unread':
        return this.notifications.filter(n => !n.isRead);
      case 'read':
        return this.notifications.filter(n => n.isRead);
      default:
        return this.notifications;
    }
  }

  formatRelativeTime(dateString: string): string {
    return this.notificationService.formatDate(dateString);
  }

  formatDateTime(dateString: string): string {
    return this.notificationService.formatDateTime(dateString);
  }

  formatOrderDate(dateString: string): string {
    return this.orderService.formatOrderDate(dateString);
  }

  getIcon(type: string): string {
    return this.notificationService.getNotificationIcon(type);
  }

  getColor(type: string): string {
    return this.notificationService.getNotificationColor(type);
  }

  getTypeDisplayName(type: string): string {
    return this.notificationService.getTypeDisplayName(type);
  }

  getUserDisplayName(notification: Notification): string {
    if (notification.userFullName) {
      return notification.userFullName;
    }
    if (notification.relatedUserName) {
      return notification.relatedUserName;
    }
    if (notification.user && notification.user.fullName) {
      return notification.user.fullName;
    }
    if (notification.user && notification.user.username) {
      return notification.user.username;
    }
    return 'Utilisateur';
  }

  getStatusColor(status: string): string {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'delivered':
        return 'success';
      case 'pending':
      case 'en_attente':
        return 'warning';
      case 'cancelled':
      case 'deleted':
      case 'cancelled':
        return 'danger';
      case 'shipped':
        return 'info';
      default:
        return 'secondary';
    }
  }

  getStatusIcon(status: string): string {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'delivered':
        return 'bi-check-circle';
      case 'pending':
      case 'en_attente':
        return 'bi-clock';
      case 'cancelled':
      case 'deleted':
      case 'cancelled':
        return 'bi-x-circle';
      case 'shipped':
        return 'bi-truck';
      default:
        return 'bi-question-circle';
    }
  }

  refreshDashboard(): void {
    this.statsLoading = true;
    this.loadDashboardData();
    this.loadNotifications();
  }

  isAuthenticated(): boolean {
    return this.tokenService.isAuthenticated();
  }
}