import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = 'http://localhost:8080/user';

  constructor(public http: HttpClient) {}

  // ============================
  // AUTHENTICATION
  // ============================

  register(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/register`, data).pipe(
      catchError(this.handleError)
    );
  }

  login(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data).pipe(
      catchError(this.handleError)
    );
  }

  // ============================
  // USER MANAGEMENT - CRUD
  // ============================

  getAllUsers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/all`).pipe(
      catchError(this.handleError)
    );
  }

  getUserById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  getUserByUsername(username: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/username/${username}`).pipe(
      catchError(this.handleError)
    );
  }

  getUserByEmail(email: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/byemail/${email}`).pipe(
      catchError(this.handleError)
    );
  }

 updateUser(id: number, data: any): Observable<any> {
  return this.http.put(`${this.apiUrl}/update/${id}`, data).pipe(
    catchError(this.handleError)
  );
}
enableUser(id: number, enabled: boolean): Observable<any> {
  return this.http.put(`${this.apiUrl}/${id}/enable`, { enabled }).pipe(
    catchError(this.handleError)
  );
}
deleteUser(id: number): Observable<any> {
  return this.http.delete(`${this.apiUrl}/delete/${id}`).pipe(
    catchError(this.handleError)
  );
}


  // ============================
  // PASSWORD RESET
  // ============================

  sendResetToken(email: string): Observable<any> {
    const params = new HttpParams().set('email', email);
    return this.http.post(`${this.apiUrl}/auth/send-token`, null, { params }).pipe(
      catchError(this.handleError)
    );
  }

  verifyToken(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/verify-token`, data).pipe(
      catchError(this.handleError)
    );
  }

  resetPassword(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/reset-password`, data).pipe(
      catchError(this.handleError)
    );
  }

  // ============================
  // ADMIN FUNCTIONS
  // ============================

  createAdmin(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/create`, data).pipe(
      catchError(this.handleError)
    );
  }

  // ============================
  // UTILITY FUNCTIONS
  // ============================

 // Dans user.service.ts - corriger checkEmailExists et checkUsernameExists
checkEmailExists(email: string): Observable<boolean> {
  return this.http.get<any>(`${this.apiUrl}/check-email/${email}`).pipe(
    map(response => response.exists),
    catchError(this.handleError)
  );
}

checkUsernameExists(username: string): Observable<boolean> {
  return this.http.get<any>(`${this.apiUrl}/check-username/${username}`).pipe(
    map(response => response.exists),
    catchError(this.handleError)
  );
}

  // ============================
  // ERROR HANDLING
  // ============================

  private handleError(error: any): Observable<never> {
    console.error('An error occurred:', error);
    
    let errorMessage = 'Une erreur est survenue';
    
    if (error.error instanceof ErrorEvent) {
      // Erreur côté client
      errorMessage = `Erreur: ${error.error.message}`;
    } else {
      // Erreur côté serveur
      if (error.error && error.error.error) {
        errorMessage = error.error.error;
      } else if (error.error) {
        errorMessage = error.error;
      } else {
        errorMessage = `Erreur ${error.status}: ${error.message}`;
      }
    }
    
    return throwError(() => new Error(errorMessage));
  }

  // ============================
  // LOGOUT (client-side only)
  // ============================

  logout(): Observable<any> {
    return new Observable(observer => {
      observer.next({ message: 'Logged out successfully' });
      observer.complete();
    });
  }
}