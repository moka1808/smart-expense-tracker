import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';
import { catchError, tap } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ExpenseService {
  private api = 'http://localhost:5000/api/expenses';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getAuthHeaders(): HttpHeaders {
    console.log('=== EXPENSE SERVICE: Getting Auth Headers ===');
    
    // Get token directly from localStorage to debug
    const token = localStorage.getItem('token');
    console.log('Direct token from localStorage:', token);
    console.log('Token type:', typeof token);
    console.log('Token valid?', token && token !== 'null' && token !== 'undefined');
    
    if (!token || token === 'null' || token === 'undefined') {
      console.error('❌ ERROR: No valid token found!');
      console.log('Checking authService.getToken():', this.authService.getToken());
      
      // Try to get from authService
      const authServiceToken = this.authService.getToken();
      if (authServiceToken) {
        console.log('Using token from authService');
        return new HttpHeaders({
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authServiceToken}`
        });
      }
      
      console.error('No token available anywhere. User needs to login.');
      return new HttpHeaders({
        'Content-Type': 'application/json'
      });
    }
    
    // Check JWT format
    const tokenParts = token.split('.');
    console.log('Token parts count:', tokenParts.length);
    
    if (tokenParts.length !== 3) {
      console.error('❌ ERROR: Invalid JWT format!');
      console.log('Token value:', token);
    } else {
      console.log('✅ Token format valid');
    }
    
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    
    console.log('Headers being sent:', headers);
    return headers;
  }

  addExpense(data: any) {
    console.log('Adding expense with headers:', this.getAuthHeaders());
    return this.http.post(this.api, data, {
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
    console.log('Request headers:', headers);
    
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
        console.error('Full error:', error);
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