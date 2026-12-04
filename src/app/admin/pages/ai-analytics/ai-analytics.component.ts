import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AdminAIService } from '../../../services/admin-ai.service';

@Component({
  selector: 'app-ai-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ai-analytics.component.html',
  styleUrls: ['./ai-analytics.component.css']
})
export class AiAnalyticsComponent implements OnInit {
  isLoading = false;
  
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
  chatResponse = '';
  isChatLoading = false;
  chatHistory: any[] = [];

  constructor(
    private http: HttpClient,
    private aiService: AdminAIService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData() {
    this.isLoading = true;
    
    // Load all data
    Promise.all([
      this.http.get<any[]>('http://localhost:5000/api/admin/users').toPromise(),
      this.http.get<any[]>('http://localhost:5000/api/admin/expenses').toPromise(),
      this.http.get<any[]>('http://localhost:5000/api/admin/categories').toPromise()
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
    this.aiService.detectFraud(this.users, this.expenses).subscribe({
      next: (res) => this.fraudAlerts = res.alerts || []
    });

    // User Behavior Analysis
    this.aiService.analyzeUserBehavior(this.users, this.expenses).subscribe({
      next: (res) => this.userInsights = res
    });

    // Financial Forecast
    this.aiService.forecastExpenses(this.expenses).subscribe({
      next: (res) => this.forecast = res
    });

    // Anomaly Detection
    this.aiService.detectAnomalies(this.expenses).subscribe({
      next: (res) => this.anomalies = res.anomalies || []
    });

    // Smart Recommendations
    this.aiService.getRecommendations(this.users, this.expenses, this.categories).subscribe({
      next: (res) => this.recommendations = res.recommendations || []
    });
  }

  askAI() {
    if (!this.chatQuery.trim()) return;
    
    this.isChatLoading = true;
    const context = {
      users: this.users.length,
      expenses: this.expenses.length,
      totalAmount: this.expenses.reduce((s, e) => s + e.amount, 0),
      fraudAlerts: this.fraudAlerts.length
    };
    
    this.aiService.askAI(this.chatQuery, context).subscribe({
      next: (res) => {
        this.chatResponse = res.response;
        this.chatHistory.unshift({
          query: this.chatQuery,
          response: res.response,
          timestamp: new Date()
        });
        this.chatQuery = '';
        this.isChatLoading = false;
      },
      error: (err) => {
        this.chatResponse = 'Sorry, I encountered an error. Please try again.';
        this.isChatLoading = false;
      }
    });
  }

  applyRecommendation(rec: any): void {
    rec.applied = true;
    if (rec.id === 'inactive-users') {
      this.router.navigate(['/admin/users']);
    } else if (rec.id === 'inactive-categories') {
      this.router.navigate(['/admin/categories']);
    } else {
      this.router.navigate(['/admin/expenses']);
    }
  }

  investigateAnomaly(anomaly: any): void {
    this.router.navigate(['/admin/expenses']);
  }

  reviewFraudAlert(alertItem: any): void {
    alertItem.reviewed = true;
    this.router.navigate(['/admin/expenses']);
  }

  getRiskColor(risk: string): string {
    switch(risk) {
      case 'high': return '#dc3545';
      case 'medium': return '#ffc107';
      default: return '#28a745';
    }
  }
}