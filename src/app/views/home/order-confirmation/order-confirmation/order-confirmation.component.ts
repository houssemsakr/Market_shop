import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { OrderService, OrderResponse } from '../../../services/order.service';
import { FactureService, FactureResponse } from '../../../services/facture.service';
import { TokenService } from '../../../services/token.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-order-confirmation',
  templateUrl: './order-confirmation.component.html',
  styleUrls: ['./order-confirmation.component.css']
})
export class OrderConfirmationComponent implements OnInit {
  orderId: number | null = null;
  order: OrderResponse | null = null;
  facture: FactureResponse | null = null;
  isLoading: boolean = true;
  isLoadingFacture: boolean = false;
  isDownloading: boolean = false;
  errorMessage: string = '';
  factureError: string = '';
  downloadSuccess: boolean = false;
  hasFacture: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private orderService: OrderService,
    private factureService: FactureService,
    private tokenService: TokenService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.orderId = +params['id'];
      if (this.orderId) {
        this.loadOrderDetails();
      } else {
        this.router.navigate(['/']);
      }
    });
  }

  loadOrderDetails(): void {
    this.isLoading = true;
    
    if (!this.orderId) {
      this.errorMessage = 'Numéro de commande invalide';
      this.isLoading = false;
      return;
    }

    console.log('🔄 Chargement des détails de la commande #' + this.orderId);
    
    this.orderService.getOrderById(this.orderId).subscribe({
      next: (order) => {
        this.order = order;
        this.isLoading = false;
        console.log('✅ Détails de la commande chargés:', order);
        
        // Charger la facture après avoir chargé la commande
        if (order) {
          this.loadFacture();
        }
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement de la commande:', error);
        this.errorMessage = 'Impossible de charger les détails de la commande. Veuillez réessayer plus tard.';
        this.isLoading = false;
        
        setTimeout(() => {
          this.router.navigate(['/orders']);
        }, 3000);
      }
    });
  }

loadFacture(): void {
  if (!this.orderId) return;
  
  this.isLoadingFacture = true;
  this.factureError = '';
  console.log('🔄 Recherche de la facture pour la commande #' + this.orderId);
  
  // Utiliser la nouvelle méthode
  this.factureService.getFactureDirectByCommande(this.orderId).pipe(
    finalize(() => this.isLoadingFacture = false)
  ).subscribe({
    next: (facture) => {
      this.facture = facture;
      this.hasFacture = true;
      console.log('✅ Détails de la facture chargés:', facture);
    },
    error: (error) => {
      console.warn('⚠️ Erreur lors de la recherche de la facture:', error.message);
      
      if (error.status === 404 || error.message.includes('non trouvée')) {
        // Pas de facture - c'est normal, on peut en générer une
        this.hasFacture = false;
        this.factureError = 'Aucune facture trouvée. Vous pouvez en générer une.';
      } else {
        this.factureError = 'Erreur lors de la recherche de la facture.';
      }
    }
  });
}

  loadFactureDetails(): void {
    if (!this.orderId) return;
    
    this.factureService.getFactureByCommande(this.orderId).subscribe({
      next: (facture) => {
        this.facture = facture;
        this.isLoadingFacture = false;
        this.hasFacture = true;
        console.log('✅ Détails de la facture chargés:', facture);
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement de la facture:', error);
        this.factureError = 'Impossible de charger les détails de la facture.';
        this.isLoadingFacture = false;
        this.hasFacture = false;
      }
    });
  }

  generateFacture(): void {
    if (!this.orderId) {
      this.factureError = 'Numéro de commande invalide';
      return;
    }
    
    console.log('🔄 Génération de la facture pour la commande #' + this.orderId);
    this.isLoadingFacture = true;
    this.factureError = '';
    
    this.factureService.genererFactureDepuisCommande(this.orderId).subscribe({
      next: (facture) => {
        this.facture = facture;
        this.isLoadingFacture = false;
        this.hasFacture = true;
        console.log('✅ Facture générée avec succès:', facture);
        
        // Afficher un message de succès
        setTimeout(() => {
          this.downloadSuccess = true;
          setTimeout(() => {
            this.downloadSuccess = false;
          }, 3000);
        }, 500);
      },
      error: (error) => {
        console.error('❌ Erreur lors de la génération de la facture:', error);
        this.factureError = this.extractErrorMessage(error);
        this.isLoadingFacture = false;
        
        // Retirer le message d'erreur après 5 secondes
        setTimeout(() => {
          this.factureError = '';
        }, 5000);
      }
    });
  }

  getOrderTotal(): number {
    if (!this.order) return 0;
    
    if (this.order.totalAmount) {
      return this.order.totalAmount;
    }
    
    if (this.order.items && this.order.items.length > 0) {
      return this.order.items.reduce((total, item) => {
        return total + (item.unitPrice * item.quantity);
      }, 0);
    }
    
    return 0;
  }

  // Méthode principale pour télécharger la facture
  downloadFacture(): void {
    if (!this.facture || !this.facture.id) {
      this.factureError = 'La facture n\'est pas disponible. Veuillez d\'abord la générer.';
      return;
    }
    
    console.log('🔄 Téléchargement de la facture #' + this.facture.id);
    this.isDownloading = true;
    this.downloadSuccess = false;
    
    const fileName = `Facture_${this.facture.numeroFacture || 'CMD' + this.orderId}.pdf`;
    
    this.factureService.downloadFacturePDF(this.facture.id).subscribe({
      next: (pdfBlob: Blob) => {
        console.log('✅ PDF reçu, taille:', pdfBlob.size, 'bytes');
        
        // Créer un URL pour le blob
        const blobUrl = URL.createObjectURL(pdfBlob);
        
        // Créer un élément <a> invisible pour le téléchargement
        const downloadLink = document.createElement('a');
        downloadLink.href = blobUrl;
        downloadLink.download = fileName;
        downloadLink.style.display = 'none';
        
        // Ajouter au document, cliquer et nettoyer
        document.body.appendChild(downloadLink);
        downloadLink.click();
        
        // Nettoyage
        setTimeout(() => {
          document.body.removeChild(downloadLink);
          URL.revokeObjectURL(blobUrl);
          
          this.isDownloading = false;
          this.downloadSuccess = true;
          console.log('✅ Facture téléchargée:', fileName);
          
          // Cacher le message de succès après 3 secondes
          setTimeout(() => {
            this.downloadSuccess = false;
          }, 3000);
        }, 100);
      },
      error: (error) => {
        console.error('❌ Erreur lors du téléchargement de la facture:', error);
        this.isDownloading = false;
        this.factureError = 'Impossible de télécharger la facture. Veuillez réessayer.';
        
        // Fallback : essayer d'ouvrir le PDF directement
        setTimeout(() => {
          window.open(`${this.factureService.apiUrl}/${this.facture?.id}/pdf`, '_blank');
        }, 500);
        
        // Retirer le message d'erreur après 5 secondes
        setTimeout(() => {
          this.factureError = '';
        }, 5000);
      }
    });
  }

  // Méthode simplifiée pour télécharger (alternative)
  downloadFactureSimple(): void {
    if (!this.facture || !this.facture.id) {
      this.factureError = 'La facture n\'est pas disponible.';
      return;
    }
    
    this.isDownloading = true;
    const fileName = `Facture_${this.facture.numeroFacture}.pdf`;
    
    this.factureService.downloadFactureSimple(this.facture.id, fileName);
    
    // Simuler la fin du téléchargement
    setTimeout(() => {
      this.isDownloading = false;
      this.downloadSuccess = true;
      
      setTimeout(() => {
        this.downloadSuccess = false;
      }, 3000);
    }, 1500);
  }

  // Voir la facture en ligne (ouvrir dans un nouvel onglet)
  viewFactureOnline(): void {
    if (this.facture && this.facture.id) {
      window.open(`${this.factureService.apiUrl}/${this.facture.id}/pdf`, '_blank');
    } else {
      this.factureError = 'La facture n\'est pas disponible pour la visualisation.';
    }
  }

  // Télécharger la facture via l'URL directe
  downloadFactureDirect(): void {
    if (this.facture && this.facture.downloadUrl) {
      // Utiliser l'URL directe du backend
      const downloadUrl = `http://localhost:8080${this.facture.downloadUrl}`;
      window.open(downloadUrl, '_blank');
    } else if (this.facture && this.facture.id) {
      this.downloadFacture();
    } else {
      this.factureError = 'La facture n\'est pas encore disponible.';
    }
  }

  // Extraire un message d'erreur lisible
  private extractErrorMessage(error: any): string {
    if (error.error?.message) {
      return error.error.message;
    }
    if (error.error?.error) {
      return error.error.error;
    }
    if (error.message) {
      return error.message;
    }
    if (error.status === 404) {
      return 'La ressource demandée n\'existe pas.';
    }
    if (error.status === 403) {
      return 'Vous n\'avez pas les permissions nécessaires.';
    }
    if (error.status === 401) {
      return 'Veuillez vous connecter pour accéder à cette ressource.';
    }
    return 'Une erreur est survenue. Veuillez réessayer.';
  }

  // Navigation
  continueShopping(): void {
    this.router.navigate(['/']);
  }

  viewOrders(): void {
    this.router.navigate(['/orders']);
  }

  viewOrderDetails(): void {
    if (this.orderId) {
      this.router.navigate(['/orders', this.orderId]);
    }
  }

  printInvoice(): void {
    window.print();
  }

  // Formater la date
  formatDate(dateString: string): string {
    if (!dateString) return 'Non définie';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  }

  // Formater la date avec l'heure
  formatDateTime(dateString: string): string {
    if (!dateString) return 'Non définie';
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

  // Formater le montant
  formatCurrency(amount: number): string {
    if (amount === null || amount === undefined) return '0,00 TND';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'TND',
      minimumFractionDigits: 2
    }).format(amount);
  }

  // Obtenir le statut de la commande en français
  getOrderStatusFrench(status: string): string {
    const statusMap: { [key: string]: string } = {
      'en_attente': 'En attente',
      'processing': 'En traitement',
      'shipped': 'Expédiée',
      'delivered': 'Livrée',
      'cancelled': 'Annulée',
      'paid': 'Payée',
      'pending': 'En attente de paiement'
    };
    return statusMap[status] || status;
  }

  // Obtenir le statut de la facture en français
  getFactureStatusFrench(status: string): string {
    const statusMap: { [key: string]: string } = {
      'EN_ATTENTE': 'En attente',
      'PAYEE': 'Payée',
      'ANNULEE': 'Annulée',
      'EN_RETARD': 'En retard',
      'PARTIELLEMENT_PAYEE': 'Partiellement payée'
    };
    return statusMap[status] || status;
  }

  // Obtenir la classe CSS pour le statut
  getStatusBadgeClass(status: string): string {
    const statusClassMap: { [key: string]: string } = {
      'en_attente': 'bg-warning',
      'processing': 'bg-info',
      'shipped': 'bg-primary',
      'delivered': 'bg-success',
      'cancelled': 'bg-danger',
      'paid': 'bg-success',
      'pending': 'bg-warning',
      'EN_ATTENTE': 'bg-warning',
      'PAYEE': 'bg-success',
      'ANNULEE': 'bg-danger',
      'EN_RETARD': 'bg-danger',
      'PARTIELLEMENT_PAYEE': 'bg-info'
    };
    return statusClassMap[status] || 'bg-secondary';
  }

  // Calculer le nombre d'articles total
  getTotalItems(): number {
    if (!this.order || !this.order.items) return 0;
    return this.order.items.reduce((total, item) => total + item.quantity, 0);
  }

  // Rafraîchir la facture
  refreshFacture(): void {
    if (this.orderId) {
      this.loadFacture();
    }
  }

  // Copier le numéro de commande dans le presse-papier
  copyOrderNumber(): void {
    if (this.orderId) {
      navigator.clipboard.writeText(this.orderId.toString())
        .then(() => {
          console.log('Numéro de commande copié:', this.orderId);
        })
        .catch(err => {
          console.error('Erreur lors de la copie:', err);
        });
    }
  }

  // Copier le numéro de facture dans le presse-papier
  copyFactureNumber(): void {
    if (this.facture?.numeroFacture) {
      navigator.clipboard.writeText(this.facture.numeroFacture)
        .then(() => {
          console.log('Numéro de facture copié:', this.facture?.numeroFacture);
        })
        .catch(err => {
          console.error('Erreur lors de la copie:', err);
        });
    }
  }
}