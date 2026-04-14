import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { TokenService } from './token.service';

export interface FactureResponse {
  id: number;
  numeroFacture: string;
  dateFacturation: string;
  dateEcheance: string;
  statut: string;
  montantHT: number;
  montantTVA: number;
  montantTTC: number;
  clientNom: string;
  commandeReference: string;
  downloadUrl: string;
}

@Injectable({
  providedIn: 'root'
})
export class FactureService {
  apiUrl = 'http://localhost:8080/factures';

  constructor(
    private http: HttpClient,
    private tokenService: TokenService
  ) {}

  private getAuthHeaders(): HttpHeaders {
    const token = this.tokenService.getToken();
    if (token) {
      return new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      });
    }
    return new HttpHeaders({
      'Content-Type': 'application/json'
    });
  }

  private getPdfHeaders(): HttpHeaders {
    const token = this.tokenService.getToken();
    if (token) {
      return new HttpHeaders({
        'Accept': 'application/pdf',
        'Authorization': `Bearer ${token}`
      });
    }
    return new HttpHeaders({
      'Accept': 'application/pdf'
    });
  }

  // =========================
  // MÉTHODE PRINCIPALE POUR CHERCHER UNE FACTURE PAR COMMANDE
  // =========================
  getFactureByCommande(commandeId: number): Observable<FactureResponse> {
    return this.getFactureDirectByCommande(commandeId).pipe(
      catchError(error => {
        console.warn('Méthode directe échouée, essai via client:', error.message);
        return this.getFactureByCommandeViaClient(commandeId);
      })
    );
  }

  // =========================
  // MÉTHODE DIRECTE (Nouvel endpoint)
  // =========================
  getFactureDirectByCommande(commandeId: number): Observable<FactureResponse> {
    return this.http.get<FactureResponse>(
      `${this.apiUrl}/commande/${commandeId}`,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError(error => {
        // Si l'endpoint n'existe pas (404), on essaie la méthode alternative
        if (error.status === 404) {
          return throwError(() => new Error('Endpoint commande non disponible'));
        }
        return throwError(() => error);
      })
    );
  }

  // =========================
  // MÉTHODE ALTERNATIVE VIA CLIENT ID
  // =========================
  private getFactureByCommandeViaClient(commandeId: number): Observable<FactureResponse> {
    // Obtenir le client ID depuis le token
    const tokenPayload = this.tokenService.getTokenPayload();
    const clientId = tokenPayload?.userId || tokenPayload?.id || 
                    (tokenPayload?.sub ? this.extractClientIdFromEmail(tokenPayload.sub) : null);
    
    if (!clientId) {
      return throwError(() => new Error('Client ID non trouvé dans le token'));
    }

    return this.getFacturesByClient(Number(clientId)).pipe(
      map(factures => {
        const facture = factures.find(f => {
          // Vérifier si la référence de commande contient l'ID
          if (f.commandeReference) {
            return f.commandeReference.includes(`CMD-${commandeId}`) || 
                   f.commandeReference.includes(commandeId.toString());
          }
          return false;
        });
        
        if (facture) {
          return facture;
        } else {
          throw new Error(`Aucune facture trouvée pour la commande ${commandeId}`);
        }
      }),
      catchError(error => {
        console.warn('Erreur lors de la recherche via client:', error);
        return throwError(() => error);
      })
    );
  }

  // =========================
  // EXTRACTION DU CLIENT ID DEPUIS L'EMAIL
  // =========================
  private extractClientIdFromEmail(email: string): number | null {
    if (!email) return null;
    
    try {
      // Format: Client211@gmail.com -> extraire 211
      const match = email.match(/Client(\d+)@/);
      if (match && match[1]) {
        return parseInt(match[1], 10);
      }
      return null;
    } catch {
      return null;
    }
  }

  // =========================
  // OBTENIR LES FACTURES D'UN CLIENT
  // =========================
  getFacturesByClient(clientId: number): Observable<FactureResponse[]> {
    return this.http.get<FactureResponse[]>(
      `${this.apiUrl}/client/${clientId}`,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Erreur lors de la récupération des factures:', error);
        
        if (error.status === 500 && error.message?.includes('CORS')) {
          // Erreur CORS - essayer sans credentials
          return this.http.get<FactureResponse[]>(
            `${this.apiUrl}/client/${clientId}`,
            { 
              headers: this.getAuthHeaders()
              // Retirer withCredentials pour éviter l'erreur CORS
            }
          ).pipe(
            catchError(secondError => {
              console.error('Deuxième erreur (sans credentials):', secondError);
              return of([]);
            })
          );
        }
        
        return of([]);
      })
    );
  }

  // =========================
  // VÉRIFIER SI UNE FACTURE EXISTE POUR UNE COMMANDE
  // =========================
  checkFactureExistsForCommande(commandeId: number): Observable<boolean> {
    return this.getFactureByCommande(commandeId).pipe(
      map(() => true),
      catchError(error => {
        if (error.message?.includes('non trouvée') || error.status === 404) {
          return of(false);
        }
        return throwError(() => error);
      })
    );
  }

  // =========================
  // GÉNÉRER UNE FACTURE DEPUIS UNE COMMANDE
  // =========================
  genererFactureDepuisCommande(commandeId: number): Observable<FactureResponse> {
    return this.http.post<FactureResponse>(
      `${this.apiUrl}/depuis-commande/${commandeId}`,
      {},
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError(error => {
        console.error('Erreur lors de la génération de la facture:', error);
        
        // Retry sans credentials si erreur CORS
        if (error.status === 500 && error.message?.includes('CORS')) {
          return this.http.post<FactureResponse>(
            `${this.apiUrl}/depuis-commande/${commandeId}`,
            {},
            { 
              headers: this.getAuthHeaders()
            }
          );
        }
        
        return throwError(() => error);
      })
    );
  }

  // =========================
  // TÉLÉCHARGER LE PDF DE LA FACTURE
  // =========================
  downloadFacturePDF(factureId: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/${factureId}/pdf`,
      { 
        responseType: 'blob',
        headers: this.getPdfHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError(error => {
        console.error('Erreur lors du téléchargement PDF:', error);
        
        // Retry sans credentials si erreur CORS
        if (error.status === 500 && error.message?.includes('CORS')) {
          return this.http.get(
            `${this.apiUrl}/${factureId}/pdf`,
            { 
              responseType: 'blob',
              headers: this.getPdfHeaders()
            }
          );
        }
        
        return throwError(() => error);
      })
    );
  }

  // =========================
  // MÉTHODE UTILITAIRE POUR TÉLÉCHARGER UN FICHIER
  // =========================
  downloadFile(blob: Blob, fileName: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    
    setTimeout(() => {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 100);
  }

  // =========================
  // TÉLÉCHARGEMENT SIMPLIFIÉ
  // =========================
  downloadFactureSimple(factureId: number, fileName?: string): void {
    this.downloadFacturePDF(factureId).subscribe({
      next: (blob: Blob) => {
        const actualFileName = fileName || `facture-${factureId}.pdf`;
        this.downloadFile(blob, actualFileName);
      },
      error: (error) => {
        console.error('Erreur de téléchargement:', error);
        // Fallback : ouvrir le PDF directement
        window.open(`${this.apiUrl}/${factureId}/pdf`, '_blank');
      }
    });
  }

  // =========================
  // OBTENIR UNE FACTURE PAR ID
  // =========================
  getFactureById(id: number): Observable<FactureResponse> {
    return this.http.get<FactureResponse>(
      `${this.apiUrl}/${id}`,
      { 
        headers: this.getAuthHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError(error => {
        console.error('Erreur lors de la récupération de la facture:', error);
        
        // Retry sans credentials si erreur CORS
        if (error.status === 500 && error.message?.includes('CORS')) {
          return this.http.get<FactureResponse>(
            `${this.apiUrl}/${id}`,
            { 
              headers: this.getAuthHeaders()
            }
          );
        }
        
        return throwError(() => error);
      })
    );
  }

  // =========================
  // FORMATEURS
  // =========================
  formatDate(dateString: string): string {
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

  formatCurrency(amount: number): string {
    if (amount === null || amount === undefined) return '0,00 TND';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'TND',
      minimumFractionDigits: 2
    }).format(amount);
  }

  // =========================
  // MÉTHODES DE DÉPANNAGE
  // =========================
  
  // Test de connexion au backend
  testConnection(): Observable<any> {
    return this.http.get(this.apiUrl, {
      headers: this.getAuthHeaders(),
      withCredentials: true
    }).pipe(
      catchError(error => {
        console.log('Test de connexion (avec credentials):', error.status);
        
        // Test sans credentials
        return this.http.get(this.apiUrl, {
          headers: this.getAuthHeaders()
        }).pipe(
          catchError(secondError => {
            console.log('Test de connexion (sans credentials):', secondError.status);
            return throwError(() => new Error('Impossible de se connecter au serveur'));
          })
        );
      })
    );
  }

  // Obtenir le client ID depuis le token
  getCurrentClientId(): number | null {
    const tokenPayload = this.tokenService.getTokenPayload();
    
    // Essayer différentes clés possibles
    const possibleKeys = ['userId', 'id', 'clientId', 'user_id', 'sub_id'];
    
    for (const key of possibleKeys) {
      if (tokenPayload?.[key]) {
        const id = Number(tokenPayload[key]);
        if (!isNaN(id)) {
          return id;
        }
      }
    }
    
    // Essayer d'extraire depuis l'email
    if (tokenPayload?.sub) {
      const idFromEmail = this.extractClientIdFromEmail(tokenPayload.sub);
      if (idFromEmail) {
        return idFromEmail;
      }
    }
    
    return null;
  }

  // Vérifier si l'utilisateur est authentifié
  isAuthenticated(): boolean {
    return this.tokenService.isAuthenticated();
  }

  // Obtenir les headers pour le débogage
  debugHeaders(): any {
    const token = this.tokenService.getToken();
    return {
      tokenExists: !!token,
      tokenLength: token?.length || 0,
      headers: this.getAuthHeaders().keys(),
      clientId: this.getCurrentClientId()
    };
  }
}