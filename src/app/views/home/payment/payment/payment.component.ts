import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { OrderService, OrderRequest, OrderResponse } from '../../../services/order.service';
import { TokenService } from '../../../services/token.service';
import { CartService } from '../../../services/cart.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-payment',
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.css']
})
export class PaymentComponent implements OnInit {
  orderSummary: any = null;
  orderData: any = {
    city: '',
    neighborhood: '',
    post: '',
    status: 'en_attente'
  };
  
  isProcessing: boolean = false;
  successMessage: string = '';
  errorMessage: string = '';

  constructor(
    private orderService: OrderService,
    private tokenService: TokenService,
    private cartService: CartService,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    // Récupérer le récapitulatif de la commande depuis localStorage
    const pendingOrder = localStorage.getItem('pendingOrder');
    
    if (!pendingOrder) {
      this.router.navigate(['/cart']);
      return;
    }
    
    this.orderSummary = JSON.parse(pendingOrder);
  }

  // Calculer le total
  getTotalAmount(): number {
    if (!this.orderSummary) return 0;
    return this.orderSummary.items.reduce((sum: number, item: any) => 
      sum + (item.unitPrice * item.quantity), 0);
  }

  // Méthode pour récupérer l'ID client depuis le backend
private async getClientIdFromBackend(): Promise<number> {
    console.log('=== Getting client ID from backend ===');
    
    // Option 1 : Récupérer l'ID directement depuis le token (méthode préférée)
    const userId = this.tokenService.extractUserId();
    console.log('User ID from token:', userId);
    
    if (userId && userId > 0) {
        console.log('✅ Using user ID from JWT token:', userId);
        return userId;
    }
    
    // Option 2 : Fallback à l'appel API si l'ID n'est pas dans le token
    const email = this.tokenService.extractEmail();
    console.log('Email from token:', email);
    
    if (!email) {
        throw new Error('Email not found in token. Please login again.');
    }
    
    try {
        console.log('Calling /user/byemail/' + email);
        
        // Essayer d'abord sans headers d'authentification (endpoint public)
        const response: any = await this.http.get(
            `http://localhost:8080/user/byemail/${encodeURIComponent(email)}`
        ).toPromise();
        
        console.log('✅ Response from /user/byemail:', response);
        
        // Vérifier la structure de la réponse
        if (response && response.id) {
            const clientId = Number(response.id);
            console.log('Client ID found:', clientId);
            return clientId;
        } else if (response && typeof response === 'object') {
            // Si la réponse est un objet _User complet
            const keys = Object.keys(response);
            console.log('Response keys:', keys);
            
            // Chercher un champ qui pourrait être l'ID
            const possibleIdFields = ['id', 'userId', 'user_id', 'clientId', 'client_id'];
            for (const field of possibleIdFields) {
                if (response[field] !== undefined && response[field] !== null) {
                    const clientId = Number(response[field]);
                    console.log(`Client ID found in field '${field}':`, clientId);
                    return clientId;
                }
            }
        }
        
        throw new Error('Client ID not found in response');
        
    } catch (error: any) {
        console.error('❌ Error fetching client ID:', error);
        
        // Si l'endpoint public échoue, essayer avec authentification
        if (error.status === 401 || error.status === 403) {
            console.log('Endpoint requires authentication. Trying with auth headers...');
            
            try {
                const responseWithAuth: any = await this.http.get(
                    `http://localhost:8080/user/byemail/${encodeURIComponent(email)}`,
                    { 
                        headers: this.orderService.getAuthHeaders() 
                    }
                ).toPromise();
                
                console.log('✅ Response with auth headers:', responseWithAuth);
                
                if (responseWithAuth && responseWithAuth.id) {
                    const clientId = Number(responseWithAuth.id);
                    console.log('Client ID found (with auth):', clientId);
                    return clientId;
                }
            } catch (authError: any) {
                console.error('❌ Error with auth headers:', authError);
            }
        }
        
        // Vérifier si c'est une erreur 404 (utilisateur non trouvé)
        if (error.status === 404) {
            throw new Error(`User with email ${email} not found. Please check your account.`);
        }
        
        // Vérifier si c'est une erreur 500 (erreur serveur)
        if (error.status === 500) {
            const errorMessage = error.error?.message || error.message;
            if (errorMessage.includes("User not found")) {
                throw new Error(`User with email ${email} not found in database.`);
            }
        }
        
        // Si tout échoue, utiliser une valeur par défaut ou lancer une exception
        console.warn('⚠️ Could not retrieve client ID. Using fallback value...');
        
        // Option 3 : Utiliser l'email comme identifiant dans l'OrderRequestDTO
        // (votre service _OrderService accepte soit un ID soit un email)
        // Pour cette option, on peut retourner l'email sous forme de chaîne
        // Mais on doit ajuster le type de retour
        
        throw new Error(`Failed to retrieve client information: ${error.message || 'Unknown error'}. Please try again or contact support.`);
    }
}

  // Méthode principale pour passer la commande
// Version alternative de placeOrder()
async placeOrder(): Promise<void> {
    if (this.isProcessing) return;
    
    // Validation
    if (!this.orderData.city || !this.orderData.neighborhood || !this.orderData.post) {
        this.errorMessage = 'Veuillez remplir tous les champs obligatoires';
        setTimeout(() => this.errorMessage = '', 3000);
        return;
    }
    
    this.isProcessing = true;
    this.errorMessage = '';
    this.successMessage = '';
    
    try {
        // 1. Déboguer le token
        this.tokenService.debugToken();
        
        // 2. Obtenir l'ID client
        const clientId = await this.getClientIdFromBackend();
        console.log('✅ Client ID:', clientId);
        
        // 3. Préparer la requête
        const orderRequest: OrderRequest = {
            city: this.orderData.city,
            neighborhood: this.orderData.neighborhood,
            post: this.orderData.post,
            clientId: clientId,
            status: this.orderData.status || 'en_attente',
            items: this.orderSummary.items.map((item: any) => ({
                productId: item.productId,
                quantity: item.quantity
            }))
        };
        
        console.log('📤 Order request:', orderRequest);
        
        // 4. Essayer avec fetch API d'abord
        const token = this.tokenService.getToken();
        const authToken = token?.startsWith('Bearer ') ? token : `Bearer ${token}`;
        
        console.log('🔐 Using auth token:', authToken?.substring(0, 50) + '...');
        
        const fetchResponse = await fetch('http://localhost:8080/orders/create-with-items', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken || ''
            },
            body: JSON.stringify(orderRequest)
        });
        
        console.log('📊 Fetch response status:', fetchResponse.status);
        
        if (fetchResponse.ok) {
            const data = await fetchResponse.json();
            console.log('✅ Order created via fetch:', data);
            
            this.isProcessing = false;
            this.successMessage = `✅ Commande créée avec succès ! Numéro: ${data.id}`;
            
            this.cartService.clearCart();
            localStorage.removeItem('pendingOrder');
            localStorage.removeItem('cartItems');
            
            setTimeout(() => {
                this.router.navigate(['/order-confirmation', data.id]);
            }, 3000);
        } else {
            const errorText = await fetchResponse.text();
            console.error('❌ Fetch error:', errorText);
            
            // Fallback à HttpClient
            console.log('🔄 Fallback to HttpClient...');
            this.orderService.createOrder(orderRequest).subscribe({
                next: (response) => {
                    this.handleOrderSuccess(response);
                },
                error: (error) => {
                    this.handleOrderError(error);
                }
            });
        }
        
    } catch (error: any) {
        this.isProcessing = false;
        console.error('❌ Error in order process:', error);
        this.errorMessage = error.message || 'Erreur inattendue';
        setTimeout(() => this.errorMessage = '', 5000);
    }
}

private handleOrderSuccess(response: OrderResponse): void {
    console.log('✅ Order created via HttpClient:', response);
    
    this.isProcessing = false;
    this.successMessage = `✅ Commande créée avec succès ! Numéro: ${response.id}`;
    
    this.cartService.clearCart();
    localStorage.removeItem('pendingOrder');
    localStorage.removeItem('cartItems');
    
    setTimeout(() => {
        this.router.navigate(['/order-confirmation', response.id]);
    }, 3000);
}

private handleOrderError(error: any): void {
    this.isProcessing = false;
    console.error('❌ HttpClient error:', {
        status: error.status,
        statusText: error.statusText,
        error: error.error,
        message: error.message
    });
    
    let errorMsg = 'Erreur lors de la création de la commande';
    
    if (error.status === 401) {
        errorMsg = 'Erreur d\'authentification. Veuillez vous reconnecter.';
       
        setTimeout(() => this.router.navigate(['/login']), 2000);
    } else if (error.status === 400) {
        errorMsg = error.error?.error || 'Données invalides';
    } else if (error.status === 404) {
        errorMsg = 'Client ou produit non trouvé';
    } else if (error.status === 500) {
        errorMsg = 'Erreur serveur. Veuillez réessayer plus tard.';
    }
    
    this.errorMessage = errorMsg;
    setTimeout(() => this.errorMessage = '', 5000);
}

  // Méthode de test avec ID client fixe
  placeOrderWithTestId(): void {
    if (this.isProcessing) return;
    
    if (!this.orderData.city || !this.orderData.neighborhood || !this.orderData.post) {
      this.errorMessage = 'Veuillez remplir tous les champs obligatoires';
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }
    
    this.isProcessing = true;
    
    // TEST : Remplacez 1 par un ID client réel de votre base de données
    const TEST_CLIENT_ID = 1;
    
    console.log('⚠️ USING TEST CLIENT ID:', TEST_CLIENT_ID);
    
    const orderRequest: OrderRequest = {
      city: this.orderData.city,
      neighborhood: this.orderData.neighborhood,
      post: this.orderData.post,
      clientId: TEST_CLIENT_ID,
      status: this.orderData.status || 'en_attente',
      items: this.orderSummary.items.map((item: any) => ({
        productId: item.productId,
        quantity: item.quantity
      }))
    };
    
    console.log('Test order request:', orderRequest);
    
    this.orderService.createOrder(orderRequest).subscribe({
      next: (response) => {
        this.isProcessing = false;
        this.successMessage = `✅ Commande créée (TEST)! Numéro: ${response.id}`;
        
        this.cartService.clearCart();
        localStorage.removeItem('pendingOrder');
        localStorage.removeItem('cartItems');
        
        setTimeout(() => {
          this.router.navigate(['/order-confirmation', response.id]);
        }, 3000);
      },
      error: (error) => {
        this.isProcessing = false;
        console.error('Test order error:', error);
        
        if (error.status === 400 && error.error?.message?.includes('Cannot deserialize value of type `java.lang.Long`')) {
          this.errorMessage = `Erreur: L'ID client ${TEST_CLIENT_ID} n'est peut-être pas valide. Essayez un autre ID.`;
        } else {
          this.errorMessage = 'Erreur: ' + (error.error?.message || error.message);
        }
        
        setTimeout(() => this.errorMessage = '', 5000);
      }
    });
  }

  // Annuler la commande
  cancelOrder(): void {
    localStorage.removeItem('pendingOrder');
    this.router.navigate(['/cart']);
  }

  // Continuer les achats
  continueShopping(): void {
    this.router.navigate(['/']);
  }

  // Méthode de débogage
  debugInfo(): void {
    console.log('=== Payment Component Debug ===');
    
    // Token info
    console.log('Token:', this.tokenService.getToken()?.substring(0, 50) + '...');
    console.log('Is authenticated:', this.tokenService.isAuthenticated());
    
    // User info
    const email = this.tokenService.extractEmail();
    console.log('Email from token:', email);
    
    const userId = this.tokenService.extractUserId();
    console.log('User ID from token:', userId);
    
    // Order info
    console.log('Order data:', this.orderData);
    console.log('Order summary:', this.orderSummary);
    
    // Test l'appel API
    if (email) {
      console.log('Testing API call to /user/byemail...');
      this.http.get(`http://localhost:8080/user/byemail/${email}`, {
        headers: this.orderService.getAuthHeaders()
      }).subscribe({
        next: (response) => {
          console.log('✅ API Response:', response);
        },
        error: (error) => {
          console.error('❌ API Error:', error);
        }
      });
    }
  }
}