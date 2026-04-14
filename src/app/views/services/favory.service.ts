import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { TokenService } from './token.service';

export interface FavoriDTO {
  id: number;
  createdAt?: string;
  product: {
    id: number;
    name: string;
    description: string;
    price: number;
    image?: string;
    inStock: boolean;
    category?: {
      id: number;
      name: string;
    }
  }
}

export interface FavoriSimpleResponse {
  success: boolean;
  favoris: FavoriDTO[];
  count: number;
  error?: string;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FavoryService {
  private apiUrl = 'http://localhost:8080/favorie';

  constructor(
    private http: HttpClient,
    private tokenService: TokenService
  ) { }

  // Ajouter un produit aux favoris (ancienne méthode)
  addToFavoris(productId: number): Observable<any> {
    const clientId = this.tokenService.extractUserId();
    if (!clientId) {
      throw new Error('Utilisateur non connecté');
    }
    
    const favorie = {
      client: { id: clientId },
      products: { id: productId }
    };
    
    return this.http.post(`${this.apiUrl}/add`, favorie);
  }

  // Ajouter un produit aux favoris avec client et produit ID
  addFavoriByClient(clientId: number, productId: number): Observable<any> {
    console.log(`📤 Envoi POST vers: ${this.apiUrl}/add/${clientId}/${productId}`);
    return this.http.post(`${this.apiUrl}/add/${clientId}/${productId}`, null);
  }

  // Obtenir les favoris d'un client (NOUVELLE VERSION avec DTO)
  getFavorisByClient(clientId: number): Observable<FavoriDTO[]> {
    console.log(`📤 Envoi GET vers: ${this.apiUrl}/byclient/simple/${clientId}`);
    
    return this.http.get<FavoriSimpleResponse>(`${this.apiUrl}/byclient/simple/${clientId}`).pipe(
      map(response => {
        console.log('✅ Réponse endpoint simple:', response);
        
        if (response.success && response.favoris) {
          console.log(`✅ ${response.favoris.length} favoris chargés`);
          return response.favoris;
        } else {
          console.error('❌ Erreur dans la réponse:', response.error);
          return [];
        }
      }),
      catchError(error => {
        console.error('❌ Erreur HTTP endpoint simple:', error);
        
        // Fallback à l'ancien endpoint en cas d'erreur 404 (endpoint simple non trouvé)
        return this.getFavorisByClientFallback(clientId);
      })
    );
  }

  // Fallback à l'ancien endpoint
  private getFavorisByClientFallback(clientId: number): Observable<FavoriDTO[]> {
    console.log(`🔄 Tentative avec ancien endpoint: ${this.apiUrl}/byclient/${clientId}`);
    
    return this.http.get<any[]>(`${this.apiUrl}/byclient/${clientId}`).pipe(
      map(favoris => {
        console.log('✅ Ancien endpoint réussi, favoris:', favoris?.length || 0);
        
        // Convertir l'ancienne structure vers la nouvelle structure DTO
        return this.convertToFavoriDTO(favoris);
      }),
      catchError(fallbackError => {
        console.error('❌ Erreur ancien endpoint:', fallbackError);
        return of([]);
      })
    );
  }

  // Convertir l'ancienne structure vers DTO
  private convertToFavoriDTO(favoris: any[]): FavoriDTO[] {
    if (!Array.isArray(favoris)) {
      return [];
    }
    
    return favoris.map(favori => {
      // Vérifier la structure des données
      const product = favori.products || favori.product || {};
      const category = product.category || {};
      
      return {
        id: favori.id || 0,
        createdAt: favori.createdAt || new Date().toISOString(),
        product: {
          id: product.id || 0,
          name: product.name || 'Produit sans nom',
          description: product.description || 'Pas de description',
          price: product.price || 0,
          image: product.image || null,
          inStock: product.inStock !== undefined ? product.inStock : true,
          category: category.id ? {
            id: category.id,
            name: category.name || 'Sans catégorie'
          } : undefined
        }
      };
    });
  }

  // Supprimer un favori par ID
  deleteFavori(favoriId: number): Observable<any> {
    console.log(`🗑️ Suppression favori ID: ${favoriId}`);
    return this.http.delete(`${this.apiUrl}/delete/${favoriId}`);
  }

  // Supprimer un favori par client et produit
  removeFavoriByClient(clientId: number, productId: number): Observable<any> {
    console.log(`📤 Envoi DELETE vers: ${this.apiUrl}/remove/${clientId}/${productId}`);
    return this.http.delete(`${this.apiUrl}/remove/${clientId}/${productId}`);
  }

  // Vérifier si un produit est dans les favoris
  checkIfProductInFavoris(clientId: number, productId: number): Observable<boolean> {
    return this.http.get<any>(`${this.apiUrl}/check/${clientId}/${productId}`).pipe(
      map(response => {
        console.log('✅ Réponse vérification favori:', response);
        return response.isFavori || false;
      }),
      catchError(error => {
        console.error('❌ Erreur lors de la vérification des favoris:', error);
        return of(false);
      })
    );
  }

  // Synchroniser les favoris
  syncFavoris(clientId: number): Observable<FavoriDTO[]> {
    return this.getFavorisByClient(clientId);
  }
}