import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  private api = 'http://localhost:5000/api/expenses';

  constructor(private http: HttpClient) {}

  getUserExpenses(userId: string) {
    return this.http.get<any[]>(`${this.api}/${userId}`);
  }
}
