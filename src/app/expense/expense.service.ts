import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';
import { catchError, tap } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class ExpenseService {
  private api = 'http://localhost:5000/api/expenses';
  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  private getAuthHeaders(): HttpHeaders {
    if (!this.isBrowser) {
      return new HttpHeaders({ 'Content-Type': 'application/json' });
    }
    
    const token = localStorage.getItem('token');
    
    if (!token || token === 'null' || token === 'undefined') {
      return new HttpHeaders({ 'Content-Type': 'application/json' });
    }
    
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  addExpense(data: any) {
    // Get current user to ensure userId is sent
    const currentUser = this.authService.getCurrentUser();
    
    // Add userId to the payload
    const payload = {
      ...data,
      userId: currentUser?._id
    };
    
    console.log('📤 Adding expense for user:', currentUser?._id);
    console.log('Payload:', payload);
    
    return this.http.post(this.api, payload, {
      headers: this.getAuthHeaders()
    }).pipe(
      tap(response => console.log('Add expense success:', response)),
      catchError(error => {
        console.error('Add expense error:', error);
        return throwError(() => error);
      })
    );
  }

  getExpenses() {
    console.log('=== FETCHING EXPENSES ===');
    const headers = this.getAuthHeaders();
    
    return this.http.get<any[]>(this.api, {
      headers: headers
    }).pipe(
      tap(response => {
        console.log('Get expenses success:', response?.length || 0, 'items');
      }),
      catchError(error => {
        console.error('Get expenses error:', error);
        console.error('Error status:', error.status);
        console.error('Error message:', error.message);
        return throwError(() => error);
      })
    );
  }

  updateExpense(id: string, data: any) {
    return this.http.put(`${this.api}/${id}`, data, {
      headers: this.getAuthHeaders()
    });
  }

  deleteExpense(id: string) {
    return this.http.delete(`${this.api}/${id}`, {
      headers: this.getAuthHeaders()
    });
  }
}