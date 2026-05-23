import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  selector: 'app-ai-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ai-analytics.component.html',
  styleUrls: ['./ai-analytics.component.css']
})
export class AiAnalyticsComponent implements OnInit {
  isLoading = false;
  isChatLoading = false;
  
  // Data
  users: any[] = [];
  expenses: any[] = [];
  categories: any[] = [];
  
  // AI Results
  fraudAlerts: any[] = [];
  userInsights: any = null;
  forecast: any = null;
  anomalies: any[] = [];
  recommendations: any[] = [];
  
  // UI State
  selectedTab = 'overview';
  chatQuery = '';
  chatHistory: any[] = [];

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadData();
  }

  getAuthHeaders() {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  loadData() {
    this.isLoading = true;
    
    // Load all data in parallel
    Promise.all([
      this.http.get<any[]>('http://localhost:5000/api/admin/users', { headers: this.getAuthHeaders() }).toPromise(),
      this.http.get<any[]>('http://localhost:5000/api/admin/expenses', { headers: this.getAuthHeaders() }).toPromise(),
      this.http.get<any[]>('http://localhost:5000/api/admin/categories', { headers: this.getAuthHeaders() }).toPromise()
    ]).then(([users, expenses, categories]) => {
      this.users = users || [];
      this.expenses = expenses || [];
      this.categories = categories || [];
      
      // Run AI Analysis
      this.runAIAnalysis();
      this.isLoading = false;
    }).catch(err => {
      console.error('Error loading data:', err);
      this.isLoading = false;
    });
  }

  runAIAnalysis() {
    // Fraud Detection
    this.http.post('http://localhost:5000/api/admin/ai/detect-fraud', 
      { users: this.users, expenses: this.expenses }, 
      { headers: this.getAuthHeaders() }
    ).subscribe({
      next: (res: any) => this.fraudAlerts = res.alerts || []
    });

    // User Behavior Analysis
    this.http.post('http://localhost:5000/api/admin/ai/user-behavior', 
      { users: this.users, expenses: this.expenses }, 
      { headers: this.getAuthHeaders() }
    ).subscribe({
      next: (res: any) => this.userInsights = res
    });

    // Financial Forecast
    this.http.post('http://localhost:5000/api/admin/ai/forecast', 
      { expenses: this.expenses }, 
      { headers: this.getAuthHeaders() }
    ).subscribe({
      next: (res: any) => this.forecast = res
    });

    // Anomaly Detection
    this.http.post('http://localhost:5000/api/admin/ai/anomalies', 
      { expenses: this.expenses }, 
      { headers: this.getAuthHeaders() }
    ).subscribe({
      next: (res: any) => this.anomalies = res.anomalies || []
    });

    // Recommendations
    this.http.post('http://localhost:5000/api/admin/ai/recommendations', 
      { users: this.users, expenses: this.expenses, categories: this.categories }, 
      { headers: this.getAuthHeaders() }
    ).subscribe({
      next: (res: any) => this.recommendations = res.recommendations || []
    });
  }

  askAI() {
    if (!this.chatQuery.trim()) return;
    
    this.isChatLoading = true;
    
    const context = {
      users: this.users.length,
      expenses: this.expenses.length,
      totalAmount: this.expenses.reduce((s, e) => s + (e.amount || 0), 0),
      fraudAlerts: this.fraudAlerts.length,
      inactiveUsers: this.userInsights?.inactiveUsers || 0
    };
    
    this.http.post('http://localhost:5000/api/admin/ai/chat', 
      { query: this.chatQuery, context: context }, 
      { headers: this.getAuthHeaders() }
    ).subscribe({
      next: (res: any) => {
        this.chatHistory.unshift({
          query: this.chatQuery,
          response: res.response,
          timestamp: new Date()
        });
        this.chatQuery = '';
        this.isChatLoading = false;
      },
      error: (err) => {
        console.error('Chat error:', err);
        this.chatHistory.unshift({
          query: this.chatQuery,
          response: 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date()
        });
        this.chatQuery = '';
        this.isChatLoading = false;
      }
    });
  }

  getRiskColor(risk: string): string {
    switch(risk) {
      case 'high': return '#dc3545';
      case 'medium': return '#ffc107';
      default: return '#28a745';
    }
  }

  refreshData() {
    this.loadData();
  }
}