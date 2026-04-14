import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface PaymentRequest {
  orderId: number;
  clientId: number;
  paymentMethodId?: string;
  paymentMethodType?: string;
}

export interface PaymentResponse {
  clientSecret: string;
  paymentIntentId: string;
  status: string;
  message: string;
  amount: number;
  currency: string;
}

export interface Payment {
  id: number;
  stripePaymentId: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  order?: {
    id: number;
    status: string;
    products?: {
      id: number;
      name: string;
      price: number;
    };
  };
  client?: {
    id: number;
    username?: string;
    email?: string;
  };
  paymentDate: Date;
  createdAt: Date;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  // Rendre ces propriétés protected pour qu'elles soient accessibles aux classes enfant
  protected apiUrl = `${environment.urlBackend}/api/payments`;

  constructor(protected http: HttpClient) {}

  // Créer un paiement
  createPayment(paymentRequest: PaymentRequest): Promise<PaymentResponse> {
    return this.http.post<PaymentResponse>(`${this.apiUrl}/create-payment-intent`, paymentRequest)
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<PaymentResponse>;
  }

  // Créer un paiement de test
  createTestPayment(): Promise<PaymentResponse> {
    return this.http.post<PaymentResponse>(`${this.apiUrl}/test`, {})
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<PaymentResponse>;
  }

  // Confirmer un paiement
  confirmPayment(paymentIntentId: string): Promise<any> {
    return this.http.post(`${this.apiUrl}/confirm/${paymentIntentId}`, {})
      .pipe(
        catchError(this.handleError)
      )
      .toPromise();
  }

  // Rembourser un paiement
  refundPayment(paymentId: number): Promise<Payment> {
    return this.http.post<Payment>(`${this.apiUrl}/${paymentId}/refund`, {})
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<Payment>;
  }

  // Récupérer tous les paiements
  getPayments(): Promise<Payment[]> {
    return this.http.get<Payment[]>(`${this.apiUrl}`)
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<Payment[]>;
  }

  // Récupérer les paiements d'un client
  getClientPayments(clientId: number): Promise<Payment[]> {
    return this.http.get<Payment[]>(`${this.apiUrl}/client/${clientId}`)
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<Payment[]>;
  }

  // Récupérer les paiements d'une commande
  getOrderPayments(orderId: number): Promise<Payment[]> {
    return this.http.get<Payment[]>(`${this.apiUrl}/order/${orderId}`)
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<Payment[]>;
  }

  // Récupérer un paiement par ID
  getPaymentById(id: number): Promise<Payment> {
    return this.http.get<Payment>(`${this.apiUrl}/${id}`)
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<Payment>;
  }

  // Simuler un webhook (pour les tests)
  simulateWebhook(paymentIntentId: string, status: string = 'succeeded'): Promise<any> {
    return this.http.post(`${this.apiUrl}/simulate-webhook`, null, {
      params: { paymentIntentId, status }
    })
      .pipe(
        catchError(this.handleError)
      )
      .toPromise();
  }

  // Vérifier le statut du service
  getStatus(): Promise<any> {
    return this.http.get(`${this.apiUrl}/status`)
      .pipe(
        catchError(this.handleError)
      )
      .toPromise();
  }

  // Gestion des erreurs - rendre protected pour l'héritage
  protected handleError(error: any): Observable<never> {
    console.error('Erreur API Payment:', error);
    
    let errorMessage = 'Une erreur est survenue';
    
    if (error.error?.message) {
      errorMessage = error.error.message;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    return throwError(() => new Error(errorMessage));
  }
}

// Service supplémentaire pour les fonctionnalités spécifiques
@Injectable({
  providedIn: 'root'
})
export class PaymentsService extends PaymentService {
  
  // Méthodes supplémentaires spécifiques au composant
  getPaymentStatistics(): Promise<any> {
    return this.http.get(`${this.apiUrl}/statistics`)
      .pipe(
        catchError(this.handleError)
      )
      .toPromise();
  }

  exportPayments(format: 'csv' | 'pdf' | 'excel' = 'csv'): Promise<Blob> {
    return this.http.get(`${this.apiUrl}/export?format=${format}`, {
      responseType: 'blob'
    })
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<Blob>;
  }

  // Exemple d'autres méthodes spécifiques
  getRecentPayments(limit: number = 10): Promise<Payment[]> {
    return this.http.get<Payment[]>(`${this.apiUrl}/recent?limit=${limit}`)
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<Payment[]>;
  }

  searchPayments(query: string): Promise<Payment[]> {
    return this.http.get<Payment[]>(`${this.apiUrl}/search`, {
      params: { q: query }
    })
      .pipe(
        catchError(this.handleError)
      )
      .toPromise() as Promise<Payment[]>;
  }
}