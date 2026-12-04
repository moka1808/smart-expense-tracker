import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Observable } from 'rxjs';

export interface BudgetItem {
  _id?: string;
  category: string;
  amount: number;
  month: number;
  year: number;
  alertThreshold?: number;
}

@Injectable({
  providedIn: 'root'
})
export class BudgetService {
  private apiUrl = 'http://localhost:5000/api/budgets';
  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  private getHeaders(): HttpHeaders {
    const token = this.isBrowser ? localStorage.getItem('token') : null;
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    });
  }

  getBudgets(month?: number, year?: number): Observable<BudgetItem[]> {
    let params = new HttpParams();
    if (month) params = params.set('month', String(month));
    if (year) params = params.set('year', String(year));
    return this.http.get<BudgetItem[]>(this.apiUrl, { headers: this.getHeaders(), params });
  }

  saveBudget(data: BudgetItem): Observable<BudgetItem> {
    return this.http.post<BudgetItem>(this.apiUrl, data, { headers: this.getHeaders() });
  }

  updateBudget(id: string, data: Partial<BudgetItem>): Observable<BudgetItem> {
    return this.http.put<BudgetItem>(`${this.apiUrl}/${id}`, data, { headers: this.getHeaders() });
  }

  deleteBudget(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}
