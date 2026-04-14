import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { TokenService } from './token.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private isLoggedInSubject = new BehaviorSubject<boolean>(false);
  
  constructor(private tokenService: TokenService) {
    // Initialiser avec l'état actuel
    this.checkAuthStatus();
  }

  // Observable pour surveiller l'état de connexion
  get isLoggedIn$(): Observable<boolean> {
    return this.isLoggedInSubject.asObservable();
  }

  // Vérifier l'état d'authentification
  checkAuthStatus(): void {
    const isAuthenticated = this.tokenService.isAuthenticated();
    this.isLoggedInSubject.next(isAuthenticated);
  }

  // Connexion
  login(token: string): void {
    this.tokenService.storeToken(token);
    this.isLoggedInSubject.next(true);
  }

  // Déconnexion
  logout(): void {
    this.tokenService.clearSession();
    this.isLoggedInSubject.next(false);
  }
}