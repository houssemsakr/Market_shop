import { Component, OnInit } from '@angular/core';
import { NotificationService, Notification } from '../../../services/notification.service';
import { TokenService } from '../../../services/token.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {
  notifications: Notification[] = [];
  unreadCount: number = 0;
  loading: boolean = true;
  errorMessage: string = '';
  activeFilter: string = 'all';

  constructor(
    private notificationService: NotificationService,
    private tokenService: TokenService
  ) {}

  ngOnInit(): void {
    console.log('🏠 HomeComponent initialisé');
    this.loadNotifications();
    this.loadUnreadCount();
  }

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

  isAuthenticated(): boolean {
    return this.tokenService.isAuthenticated();
  }
}