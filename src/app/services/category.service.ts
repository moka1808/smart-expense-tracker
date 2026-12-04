import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private baseUrl = 'http://localhost:5000/api';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  /* ================= USER METHODS ================= */

  // GET ONLY ACTIVE CATEGORIES (USER SIDE)
  getActiveCategories(): Observable<any[]> {
    const token = this.getToken();
    let headers = new HttpHeaders();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return this.http.get<any[]>(`${this.baseUrl}/categories/active`, { headers });
  }

  /* ================= ADMIN METHODS ================= */

  // GET ALL CATEGORIES (ADMIN)
  getAll(): Observable<any[]> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.get<any[]>(`${this.baseUrl}/categories/admin`, { headers });
  }

  // POST - Add new category
  add(data: { name: string }): Observable<any> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    return this.http.post<any>(`${this.baseUrl}/categories`, data, { headers });
  }

  // PUT - Full update (replace entire category)
  update(id: string, data: { name?: string; active?: boolean }): Observable<any> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    return this.http.put<any>(`${this.baseUrl}/categories/${id}`, data, { headers });
  }

  // PATCH - Partial update (update specific fields only)
  patch(id: string, data: any): Observable<any> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    return this.http.patch<any>(`${this.baseUrl}/categories/${id}`, data, { headers });
  }

  // DELETE - Remove category
  delete(id: string): Observable<any> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    return this.http.delete<any>(`${this.baseUrl}/categories/${id}`, { headers });
  }

  // TOGGLE (uses PATCH for partial update)
  toggle(id: string, active: boolean): Observable<any> {
    return this.patch(id, { active });
  }

  private getToken(): string | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const token = localStorage.getItem('token');
    return token && token !== 'null' && token !== 'undefined' ? token : null;
  }
} 