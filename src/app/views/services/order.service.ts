import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TokenService } from './token.service';

export interface OrderItem {
  productId: number;
  quantity: number;
  unitPrice: number;
  productName: string;
  total?: number;
}

export interface OrderRequest {
  city: string;
  neighborhood: string;
  post: string;
  clientId: number;
  items: Array<{
    productId: number;
    quantity: number;
  }>;
  status?: string;
}

export interface OrderResponse {
  id: number;
  city: string;
  neighborhood: string;
  post: string;
  status: string;
  clientId: number;
  items: OrderItem[];
  totalAmount: number;
  orderDate: string;
  client?: any;
}

export interface OrderStatusUpdate {
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private apiUrl = 'http://localhost:8080/orders';

  constructor(
    private http: HttpClient,
    private tokenService: TokenService
  ) {}

  // Méthode pour obtenir les headers avec authentification
// Dans order.service.ts, modifiez la méthode getAuthHeaders
 getAuthHeaders(): HttpHeaders {
    const token = this.tokenService.getToken();
    
    // DEBUG
    console.log('🔐 Token check:');
    console.log('Token exists:', !!token);
    console.log('Token value (first 50 chars):', token ? token.substring(0, 50) + '...' : 'NO TOKEN');
    console.log('Token length:', token?.length);
    
    if (token) {
        // Vérifiez que le token a le bon format
        const tokenParts = token.split('.');
        console.log('Token parts:', tokenParts.length);
        
        if (tokenParts.length === 3) {
            try {
                const payload = JSON.parse(atob(tokenParts[1]));
                console.log('Token payload:', payload);
            } catch (e) {
                console.error('Error parsing token payload:', e);
            }
        }
        
        const headers = new HttpHeaders({
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        });
        
        console.log('Headers to send:', headers.keys());
        return headers;
    }
    
    console.warn('⚠️ No token found!');
    return new HttpHeaders({
        'Content-Type': 'application/json'
    });
}

  // Créer une commande
  createOrder(order: OrderRequest): Observable<OrderResponse> {
    // Ajouter le statut par défaut si non fourni
    if (!order.status) {
      order.status = 'en_attente';
    }
    
    console.log('Sending order to API:', order);
    console.log('Using headers:', this.getAuthHeaders().keys());
    
    // Utiliser le nouvel endpoint avec authentification
    return this.http.post<OrderResponse>(
      `${this.apiUrl}/create-with-items`, 
      order,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true // Important pour les cookies/sessions
      }
    );
  }

  // Créer une commande avec client et produit (méthode alternative)
  createOrderWithClientAndProduct(
    clientId: number, 
    productId: number, 
    order: any
  ): Observable<OrderResponse> {
    return this.http.post<OrderResponse>(
      `${this.apiUrl}/addorderbyclient/${clientId}/${productId}`, 
      order,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // Obtenir toutes les commandes
  getAllOrders(): Observable<OrderResponse[]> {
    return this.http.get<OrderResponse[]>(
      `${this.apiUrl}/Allorder`,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // Obtenir une commande par ID
  getOrderById(id: number): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(
      `${this.apiUrl}/${id}`,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // Obtenir les commandes d'un client
  getOrdersByClient(clientId: number): Observable<OrderResponse[]> {
    // Note: Assurez-vous que cet endpoint existe dans votre backend
    // Si non, vous pouvez utiliser la méthode de filtrage côté frontend
    return this.http.get<OrderResponse[]>(
      `${this.apiUrl}/client/${clientId}`,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // Alternative: Filtrer les commandes côté client
  getOrdersByClientFiltered(clientId: number): Observable<OrderResponse[]> {
    return new Observable<OrderResponse[]>(observer => {
      this.getAllOrders().subscribe({
        next: (orders) => {
          const clientOrders = orders.filter(order => 
            order.clientId === clientId || 
            (order.client && order.client.id === clientId)
          );
          observer.next(clientOrders);
          observer.complete();
        },
        error: (err) => observer.error(err)
      });
    });
  }

  // Obtenir les commandes par statut
  getOrdersByStatus(status: string): Observable<OrderResponse[]> {
    return new Observable<OrderResponse[]>(observer => {
      this.getAllOrders().subscribe({
        next: (orders) => {
          const filteredOrders = orders.filter(order => order.status === status);
          observer.next(filteredOrders);
          observer.complete();
        },
        error: (err) => observer.error(err)
      });
    });
  }

  // Mettre à jour le statut d'une commande
// Mettre à jour le statut d'une commande
updateOrderStatus(id: number, status: string): Observable<OrderResponse> {
  // Utilisez la méthode de votre backend qui existe
  // Option 1: Si vous avez un endpoint PUT simple
  const statusUpdate = { status }; // Pas besoin de type spécifique
  
  return this.http.put<OrderResponse>(
    `${this.apiUrl}/${id}`,  // Utiliser l'endpoint PUT standard
    { status: status },      // Inclure seulement le statut
    { 
      headers: this.getAuthHeaders(),
      withCredentials: true
    }
  );
  
}

  // Mettre à jour une commande complète
  updateOrder(id: number, order: OrderRequest): Observable<OrderResponse> {
    return this.http.put<OrderResponse>(
      `${this.apiUrl}/${id}`,
      order,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // Supprimer une commande
  deleteOrder(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}`,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    );
  }

  // Méthode de débogage pour vérifier le token
  debugAuth(): void {
    const token = this.tokenService.getToken();
    console.log('Token present:', !!token);
    console.log('Token length:', token?.length);
    
    if (token) {
      const headers = this.getAuthHeaders();
      console.log('Authorization header present:', headers.has('Authorization'));
      console.log('Headers:', headers.keys());
      
      // Décoder le token pour voir le contenu
      try {
        const payload = token.split('.')[1];
        if (payload) {
          const decoded = JSON.parse(atob(payload));
          console.log('Token payload:', decoded);
          console.log('User ID in token:', decoded.userId || decoded.sub || decoded.id);
        }
      } catch (e) {
        console.error('Error decoding token:', e);
      }
    }
  }

  // Vérifier si l'utilisateur est authentifié
  isAuthenticated(): boolean {
    return this.tokenService.isAuthenticated();
  }

  // Méthode utilitaire pour formater la date
  formatOrderDate(dateString: string): string {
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

  // Méthode utilitaire pour calculer le total d'une commande
  calculateTotal(order: OrderResponse): number {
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

  // Méthode pour générer un récapitulatif de commande
  generateOrderSummary(items: any[]): {
    itemCount: number;
    totalAmount: number;
    items: Array<{
      productId: number;
      productName: string;
      quantity: number;
      unitPrice: number;
      total: number;
    }>
  } {
    const summaryItems = items.map(item => ({
      productId: item.productId || item.id,
      productName: item.productName || item.name || `Produit ${item.productId}`,
      quantity: item.quantity || 1,
      unitPrice: item.unitPrice || item.price || 0,
      total: (item.quantity || 1) * (item.unitPrice || item.price || 0)
    }));

    const itemCount = summaryItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = summaryItems.reduce((sum, item) => sum + item.total, 0);

    return {
      itemCount,
      totalAmount,
      items: summaryItems
    };
  }
}