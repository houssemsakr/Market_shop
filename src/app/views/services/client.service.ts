import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class ClientService {

  apiUrl = 'http://localhost:8080/client';

  constructor(private http: HttpClient) {}


// Dans client.service.ts
register(formData: FormData) {
  return this.http.post(`${this.apiUrl}/auth/register`, formData);
}

registerForm(formData: FormData): Observable<any> {
  // Ajoutez responseType: 'text' pour accepter du texte
  return this.http.post(
    `${this.apiUrl}/auth/register`, 
    formData, 
    { responseType: 'text' }
  );
}
  getAllClients() {
    return this.http.get<any[]>(`${this.apiUrl}/clienttList`);
  }

  getClientById(id: number) {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }



  deleteClient(id: number): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/delete/${id}`, 
      { responseType: 'text' }  
    );
  }
  // Dans client.service.ts
updateClient(id: number, formData: FormData): Observable<any> {
  return this.http.put(
    `${this.apiUrl}/update/${id}`, 
    formData, 
    { responseType: 'text' }  
  );
}
enableClient(id: number, enabled: boolean): Observable<any> {
  return this.http.put(`${this.apiUrl}/${id}/enable`, { enabled });
}

getClientStats(): Observable<any> {
  return this.http.get<any>(`${this.apiUrl}/stats`);
}
}
