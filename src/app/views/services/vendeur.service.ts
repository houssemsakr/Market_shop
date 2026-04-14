import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TokenService } from './token.service'; // Assurez-vous d'avoir ce service

@Injectable({
  providedIn: 'root'
})
export class VendeurService {

  private apiUrl = 'http://localhost:8080/vendeur';

  constructor(
    private http: HttpClient,
    private tokenService: TokenService // Injecter le service de token
  ) {}

  // Méthode pour obtenir les en-têtes avec token
  private getAuthHeaders(): HttpHeaders {
    const token = this.tokenService.getToken();
    if (token) {
      return new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      });
    }
    return new HttpHeaders({
      'Content-Type': 'application/json'
    });
  }

  private getAuthHeadersForFormData(): HttpHeaders {
    const token = this.tokenService.getToken();
    if (token) {
      return new HttpHeaders({
        'Authorization': `Bearer ${token}`
        // Ne pas mettre Content-Type pour FormData
      });
    }
    return new HttpHeaders();
  }

  // ============================
  // AUTH - REGISTER
  // ============================

  register(formData: FormData): Observable<any> {
    const headers = this.getAuthHeadersForFormData();
    return this.http.post(`${this.apiUrl}/auth/register`, formData, { headers });
  }

  registerForm(formData: FormData): Observable<any> {
    const headers = this.getAuthHeadersForFormData();
    return this.http.post(
      `${this.apiUrl}/auth/register/form`, 
      formData, 
      { 
        headers,
        responseType: 'text' 
      }
    );
  }

  registerJson(data: any): Observable<any> {
    const headers = this.getAuthHeaders();
    return this.http.post(`${this.apiUrl}/auth/register`, data, { headers });
  }

  // ============================
  // VENDEUR MANAGEMENT
  // ============================

  getAllVendeurs(): Observable<any[]> {
    const headers = this.getAuthHeaders();
    return this.http.get<any[]>(`${this.apiUrl}/vendeurtList`, { headers });
  }

  getVendeurById(id: number): Observable<any> {
    const headers = this.getAuthHeaders();
    return this.http.get<any>(`${this.apiUrl}/${id}`, { headers });
  }

 updateVendeur(id: number, formData: FormData): Observable<any> {
  const headers = this.getAuthHeadersForFormData();
  return this.http.put(`${this.apiUrl}/update/${id}`, formData, { headers });
}

  deleteVendeur(id: number): Observable<any> {
    const headers = this.getAuthHeaders();
    return this.http.delete(`${this.apiUrl}/delete/${id}`, { headers });
  }

  // ============================
  // UTILITIES
  // ============================

  checkEmailExists(email: string): Observable<boolean> {
    const headers = this.getAuthHeaders();
    return this.http.get<boolean>(`${this.apiUrl}/check-email?email=${email}`, { headers });
  }
enableVendeur(id: number, enabled: boolean): Observable<any> {
  const headers = this.getAuthHeaders();
  return this.http.put(`${this.apiUrl}/${id}/enable`, { enabled }, { headers });
}
getVendeurStats(): Observable<any> {
  const headers = this.getAuthHeaders();
  return this.http.get<any>(`${this.apiUrl}/stats`, { headers });
}
  checkUsernameExists(username: string): Observable<boolean> {
    const headers = this.getAuthHeaders();
    return this.http.get<boolean>(`${this.apiUrl}/check-username?username=${username}`, { headers });
  }
}