import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class MonthlyIncomeService {
  private api = 'http://localhost:5000/api/monthly-income';

  constructor(private http: HttpClient) { }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    
    console.log('📱 MonthlyIncomeService: Token from localStorage:', token?.substring(0, 20) + '...');
    
    if (!token || token === 'null' || token === 'undefined') {
      console.error('❌ MonthlyIncomeService: No valid token found!');
      return new HttpHeaders({
        'Content-Type': 'application/json'
      });
    }
    
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  checkCurrentMonthIncome(): Observable<any> {
    console.log('📱 Checking current month income...');
    return this.http.get(`${this.api}/check`, {
      headers: this.getAuthHeaders()
    });
  }

  addMonthlyIncome(amount: number, month?: number, year?: number): Observable<any> {
    console.log('📱 Adding monthly income:', amount);
    
    const payload: any = { amount };
    if (month) payload.month = month;
    if (year) payload.year = year;
    
    return this.http.post(this.api, payload, {
      headers: this.getAuthHeaders()
    });
  }

  getAllMonthlyIncomes(): Observable<any> {
    console.log('📱 Getting all monthly incomes...');
    return this.http.get(`${this.api}/all`, {
      headers: this.getAuthHeaders()
    });
  }
}