// src/app/services/category.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private baseUrl = 'http://localhost:5000/api';

  constructor(private http: HttpClient) {}

  /* ================= ADMIN METHODS ================= */

  // GET ALL CATEGORIES (ADMIN - shows all)
  getAll(): Observable<any[]> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    
    console.log('📤 Fetching all categories with token:', token ? 'YES' : 'NO');
    
    // ✅ CORRECT ENDPOINT: /categories/admin (not /admin/categories)
    return this.http.get<any[]>(`${this.baseUrl}/categories/admin`, { headers });
  }

  // ADD CATEGORY (ADMIN)
  add(data: { name: string }): Observable<any> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    
    console.log('📤 Adding category:', data.name);
    
    // ✅ CORRECT ENDPOINT: /categories
    return this.http.post<any>(`${this.baseUrl}/categories`, data, { headers });
  }

  // TOGGLE ACTIVE / INACTIVE (ADMIN)
  toggle(id: string, active: boolean): Observable<any> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    
    console.log('📤 Toggling category:', id, 'Active:', active);
    
    // ✅ CORRECT ENDPOINT: /categories/:id
    return this.http.put<any>(`${this.baseUrl}/categories/${id}`, { active }, { headers });
  }

  // DELETE CATEGORY (ADMIN)
  delete(id: string): Observable<any> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    
    console.log('📤 Deleting category:', id);
    
    // ✅ CORRECT ENDPOINT: /categories/:id
    return this.http.delete<any>(`${this.baseUrl}/categories/${id}`, { headers });
  }

  /* ================= USER METHODS ================= */

  // GET ONLY ACTIVE CATEGORIES (USER SIDE) - FIXED: ADDED HEADERS
  getActiveCategories(): Observable<any[]> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
    
    console.log('📤 Fetching active categories with token:', token ? 'YES' : 'NO');
    
    // ✅ CORRECT ENDPOINT: /categories/active 
    return this.http.get<any[]>(`${this.baseUrl}/categories/active`, { headers });
  }

  /* ================= HELPER METHODS ================= */

  private getToken(): string | null {
    const token = localStorage.getItem('token');
    return token && token !== 'null' && token !== 'undefined' ? token : null;
  }
}