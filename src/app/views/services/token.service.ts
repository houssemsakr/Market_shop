import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TokenService {
  private readonly TOKEN_KEY = 'auth_token';
  private apiUrl = 'http://localhost:8080'; // URL de votre backend

  constructor(private http: HttpClient) {}

  // =========================
  // SAVE TOKEN
  // =========================
  storeToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  // =========================
  // GET TOKEN
  // =========================
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // =========================
  // REMOVE TOKEN
  // =========================
  removeToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
  }

  // =========================
  // EXTRACT USERNAME (JWT)
  // =========================
  extractUsername(): string {
    const token = this.getToken();
    if (!token) return '';

    try {
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) return '';
      
      const payloadJson = this.base64Decode(payloadBase64);
      const payload = JSON.parse(payloadJson);

      return payload.sub || payload.username || payload.email || '';
    } catch (error) {
      console.error('Erreur décodage token JWT', error);
      return '';
    }
  }
// Ajoutez juste cette méthode à votre TokenService existant
clearToken(): void {
    console.log('🗑️ Clearing token from localStorage');
    
    // Supprimer le token et autres données d'authentification
    localStorage.removeItem('auth_token'); // ou le nom de votre clé
    localStorage.removeItem('user_data');
    localStorage.removeItem('user_role');
        localStorage.removeItem('username');
    localStorage.removeItem('email');
    
    // Optionnel: Nettoyer d'autres données
    localStorage.removeItem('cart');
    localStorage.removeItem('pendingOrder');
    localStorage.removeItem('selectedItems');

}
  // =========================
  // EXTRACT USER ID (JWT) - MODIFIÉ
  // =========================
  extractUserId(): number | null {
    const token = this.getToken();
    if (!token) return null;

    try {
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) return null;
      
      const payloadJson = this.base64Decode(payloadBase64);
      const payload = JSON.parse(payloadJson);

      // Cherchez l'ID utilisateur dans différentes positions possibles
      const userId = payload.userId || payload.id || payload.sub_id || payload.user_id;
      
      if (userId) {
        // Convertir en nombre si c'est un nombre
        const id = Number(userId);
        return !isNaN(id) ? id : null;
      }
      
      // Si c'est un email (comme dans votre cas), retournez null
      // Vous devrez récupérer l'ID depuis le backend
      return null;
      
    } catch (error) {
      console.error('Error extracting user ID from token:', error);
      return null;
    }
  }

  // =========================
  // EXTRACT USER TYPE/ROLE
  // =========================
  extractUserType(): string {
    const token = this.getToken();
    if (!token) return '';

    try {
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) return '';
      
      const payloadJson = this.base64Decode(payloadBase64);
      const payload = JSON.parse(payloadJson);

      return payload.role || payload.userType || payload.authorities || '';
    } catch {
      return '';
    }
  }

  // =========================
  // EXTRACT EMAIL - MODIFIÉ
  // =========================
  extractEmail(): string | null {
    const token = this.getToken();
    if (!token) return null;

    try {
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) return null;
      
      const payloadJson = this.base64Decode(payloadBase64);
      const payload = JSON.parse(payloadJson);

      return payload.sub || payload.email || payload.username;
    } catch (error) {
      console.error('Error extracting email from token:', error);
      return null;
    }
  }

  // =========================
  // MÉTHODE POUR RÉCUPÉRER L'ID PAR EMAIL
  // =========================
  async getClientIdByEmail(email: string): Promise<number | null> {
    if (!email) return null;
    
    try {
      const response = await this.http.get<any>(
        `${this.apiUrl}/user/byemail/${email}`,
        { headers: this.getAuthHeaders() }
      ).toPromise();
      
      return response?.id || null;
    } catch (error) {
      console.error('Error fetching client ID by email:', error);
      return null;
    }
  }

  // =========================
  // MÉTHODE POUR OBTENIR LES HEADERS AUTH
  // =========================
  private getAuthHeaders(): any {
    const token = this.getToken();
    if (token) {
      return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };
    }
    return {
      'Content-Type': 'application/json'
    };
  }

  // =========================
  // MÉTHODE UNIFIÉE POUR OBTENIR L'ID CLIENT
  // =========================
  async getValidClientId(): Promise<number | null> {
    // Essayer d'abord d'extraire l'ID du token
    const userId = this.extractUserId();
    if (userId && !isNaN(userId)) {
      return userId;
    }
    
    // Si pas d'ID dans le token, essayer par email
    const email = this.extractEmail();
    if (email) {
      return await this.getClientIdByEmail(email);
    }
    
    return null;
  }

  // =========================
  // DÉCODAGE BASE64
  // =========================
  private base64Decode(base64: string): string {
    const paddedBase64 = base64.replace(/-/g, '+').replace(/_/g, '/');
    
    const padding = paddedBase64.length % 4;
    const padded = padding === 0 ? paddedBase64 : paddedBase64 + '='.repeat(4 - padding);
    
    try {
      return decodeURIComponent(
        atob(padded)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } catch {
      return atob(padded);
    }
  }

  // =========================
  // CHECK TOKEN VALIDITY
  // =========================
  isTokenExpired(): boolean {
    const token = this.getToken();
    if (!token) return true;

    try {
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) return true;
      
      const payloadJson = this.base64Decode(payloadBase64);
      const payload = JSON.parse(payloadJson);
      
      const now = Math.floor(Date.now() / 1000);
      
      if (payload.exp && payload.exp < now) {
        console.log('Token expiré:', new Date(payload.exp * 1000));
        return true;
      }
      
      return false;
    } catch {
      return true;
    }
  }

  // =========================
  // IS AUTHENTICATED
  // =========================
  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) {
      console.log('No token found');
      return false;
    }
    
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
      console.log('Invalid token format');
      return false;
    }
    
    const isExpired = this.isTokenExpired();
    if (isExpired) {
      console.log('Token is expired');
      this.removeToken();
    }
    
    return !isExpired;
  }

  // =========================
  // GET USER INFO
  // =========================
  getUserInfo(): any {
    const token = this.getToken();
    if (!token) return null;

    try {
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) return null;
      
      const payloadJson = this.base64Decode(payloadBase64);
      return JSON.parse(payloadJson);
    } catch {
      return null;
    }
  }
// =========================
// GET TOKEN PAYLOAD (DECODED)
// =========================
getTokenPayload(): any {
  const token = this.getToken();
  if (!token) return null;

  try {
    const payloadBase64 = token.split('.')[1];
    if (!payloadBase64) return null;
    
    const payloadJson = this.base64Decode(payloadBase64);
    return JSON.parse(payloadJson);
  } catch (error) {
    console.error('Error getting token payload:', error);
    return null;
  }
}
  // =========================
  // DEBUG TOKEN
  // =========================
  debugToken(): void {
    const token = this.getToken();
    if (!token) {
      console.log('No token available');
      return;
    }
    
    console.log('Token length:', token.length);
    console.log('Token parts:', token.split('.').length);
    
    try {
      const payloadBase64 = token.split('.')[1];
      if (payloadBase64) {
        const payloadJson = this.base64Decode(payloadBase64);
        const payload = JSON.parse(payloadJson);
        console.log('Token payload:', payload);
        console.log('Token expiration:', payload.exp ? new Date(payload.exp * 1000) : 'No exp');
        console.log('User ID in token:', this.extractUserId());
        console.log('Email in token:', this.extractEmail());
      }
    } catch (error) {
      console.error('Error debugging token:', error);
    }
  }

  // =========================
  // MÉTHODE UTILITAIRE POUR VÉRIFIER LES PERMISSIONS
  // =========================
  hasRole(role: string): boolean {
    const userType = this.extractUserType();
    return userType.includes(role);
  }

  // =========================
  // MÉTHODE POUR VÉRIFIER SI L'UTILISATEUR EST CLIENT
  // =========================
  isClient(): boolean {
    return this.hasRole('CLIENT') || this.hasRole('ROLE_CLIENT');
  }
  
extractFullName(): string {
    const token = this.getToken();
    if (!token) return '';

    try {
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) return '';
      
      const payloadJson = this.base64Decode(payloadBase64);
      const payload = JSON.parse(payloadJson);

      // Chercher le fullName dans différentes propriétés possibles
      return payload.fullName || payload.name || payload.displayName || 
             payload.username || payload.sub || '';
    } catch (error) {
      console.error('Erreur décodage token JWT', error);
      return '';
    }
  }
  // =========================
  // MÉTHODE POUR NETTOYER LES DONNÉES DE SESSION
  // =========================
  clearSession(): void {
    this.removeToken();
    localStorage.removeItem('pendingOrder');
    localStorage.removeItem('cartItems');
  }
}
