import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

export interface Notification {
  id: number;
  user?: any;
  userId?: number;
  client?: any;
  title: string;
  message: string;
  type: string;
  status: string;
  isRead: boolean;
  createdAt: string;
  link?: string;
  relatedOrderNumber?: string;
  relatedUserName?: string;
  userFullName?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = 'http://localhost:8080/api/notifications';

  constructor(private http: HttpClient) {}

  getUserNotifications(): Observable<Notification[]> {
    const token = localStorage.getItem('auth_token');
    console.log('🔑 Token présent:', !!token);
    
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    
    console.log('🌐 Requête GET vers:', this.apiUrl);
    
    return this.http.get<Notification[]>(this.apiUrl, { headers }).pipe(
      tap(response => {
        console.log('✅ Réponse reçue:', response);
        console.log('📊 Nombre de notifications:', response?.length);
        if (response && response.length > 0) {
          console.log('📝 Exemple notification:', response[0]);
        }
      }),
      catchError(error => {
        console.error('❌ Erreur API:', error);
        console.error('❌ Statut:', error.status);
        console.error('❌ Message:', error.message);
        return throwError(error);
      })
    );
  }

  getUnreadNotifications(): Observable<Notification[]> {
    const token = localStorage.getItem('auth_token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.get<Notification[]>(`${this.apiUrl}/unread`, { headers });
  }

  getUnreadCount(): Observable<{ count: number }> {
    const token = localStorage.getItem('auth_token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.get<{ count: number }>(`${this.apiUrl}/unread/count`, { headers });
  }

  markAsRead(id: number): Observable<Notification> {
    const token = localStorage.getItem('auth_token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.put<Notification>(`${this.apiUrl}/${id}/read`, {}, { headers });
  }

  markAllAsRead(): Observable<void> {
    const token = localStorage.getItem('auth_token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.put<void>(`${this.apiUrl}/read-all`, {}, { headers });
  }

  deleteNotification(id: number): Observable<void> {
    const token = localStorage.getItem('auth_token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers });
  }

  getAllNotifications(): Observable<Notification[]> {
    const token = localStorage.getItem('auth_token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.get<Notification[]>(`${this.apiUrl}/all`, { headers });
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
      return 'À l\'instant';
    } else if (diffMins < 60) {
      return `Il y a ${diffMins} min`;
    } else if (diffHours < 24) {
      return `Il y a ${diffHours} h`;
    } else if (diffDays < 7) {
      return `Il y a ${diffDays} j`;
    } else {
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    }
  }

  getNotificationIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'ORDER': 'bi bi-cart',
      'PAYMENT': 'bi bi-credit-card',
      'PROMOTION': 'bi bi-percent',
      'SYSTEM': 'bi bi-gear',
      'COMMENT': 'bi bi-chat',
      'DEFAULT': 'bi bi-bell'
    };
    return icons[type] || icons['DEFAULT'];
  }

  getNotificationColor(type: string): string {
    const colors: { [key: string]: string } = {
      'ORDER': 'primary',
      'PAYMENT': 'success',
      'PROMOTION': 'warning',
      'SYSTEM': 'info',
      'COMMENT': 'secondary',
      'DEFAULT': 'dark'
    };
    return colors[type] || colors['DEFAULT'];
  }

  getTypeDisplayName(type: string): string {
    const typeNames: { [key: string]: string } = {
      'ORDER': 'Commande',
      'PAYMENT': 'Paiement',
      'PROMOTION': 'Promotion',
      'SYSTEM': 'Système',
      'COMMENT': 'Commentaire',
      'DEFAULT': 'Notification'
    };
    return typeNames[type] || typeNames['DEFAULT'];
  }

  formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}