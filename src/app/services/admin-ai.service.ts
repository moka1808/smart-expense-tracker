import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminAIService {
  private apiUrl = 'http://localhost:5000/api/admin/ai';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  // 1. AI Fraud Detection
  detectFraud(users: any[], expenses: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/detect-fraud`, 
      { users, expenses }, 
      { headers: this.getHeaders() }
    );
  }

  // 2. AI User Behavior Analysis
  analyzeUserBehavior(users: any[], expenses: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/user-behavior`, 
      { users, expenses }, 
      { headers: this.getHeaders() }
    );
  }

  // 3. AI Financial Forecast
  forecastExpenses(expenses: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/forecast`, 
      { expenses }, 
      { headers: this.getHeaders() }
    );
  }

  // 4. AI Chat Assistant
  askAI(query: string, context: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/chat`, 
      { query, context }, 
      { headers: this.getHeaders() }
    );
  }

  // 5. AI Smart Recommendations
  getRecommendations(users: any[], expenses: any[], categories: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/recommendations`, 
      { users, expenses, categories }, 
      { headers: this.getHeaders() }
    );
  }

  // 6. AI Anomaly Detection
  detectAnomalies(expenses: any[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/anomalies`, 
      { expenses }, 
      { headers: this.getHeaders() }
    );
  }
}