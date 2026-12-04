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
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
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

  getIncomeEntries(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/entries`, {
      headers: this.getHeaders()
    });
  }

  addIncomeEntry(data: { title: string; amount: number; category: string; date: string; notes?: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/entries`, data, {
      headers: this.getHeaders()
    });
  }

  updateIncomeEntry(id: string, data: { title: string; amount: number; category: string; date: string; notes?: string }): Observable<any> {
    return this.http.put(`${this.apiUrl}/entries/${id}`, data, {
      headers: this.getHeaders()
    });
  }

  deleteIncomeEntry(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/entries/${id}`, {
      headers: this.getHeaders()
    });
  }

  clearIncomeEntries(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/entries`, {
      headers: this.getHeaders()
    });
  }
}