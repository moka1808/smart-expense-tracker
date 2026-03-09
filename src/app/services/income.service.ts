import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class IncomeService {
  private apiUrl = 'http://localhost:5000/api/income';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  // Get monthly income
  getMonthlyIncome(year: number, month: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/monthly/${year}/${month}`, {
      headers: this.getHeaders()
    });
  }

  // Get all incomes
  getAllIncomes(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/all`, {
      headers: this.getHeaders()
    });
  }

  // Set monthly income
  setMonthlyIncome(data: { amount: number, year: number, month: number, source?: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/monthly`, data, {
      headers: this.getHeaders()
    });
  }

  // Update income
  updateIncome(id: string, data: { amount: number, source?: string }): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data, {
      headers: this.getHeaders()
    });
  }

  // Delete income
  deleteIncome(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: this.getHeaders()
    });
  }
}