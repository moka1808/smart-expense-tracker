import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Loading State -->
    <div class="loading-state" *ngIf="isLoading">
      <div class="spinner"></div>
      <p>Loading dashboard data...</p>
    </div>

    <!-- Error State -->
    <div class="error-state" *ngIf="errorMessage && !isLoading">
      <i class="fas fa-exclamation-circle"></i>
      <p>{{ errorMessage }}</p>
      <button class="retry-btn" (click)="loadDashboardStats()">Retry</button>
    </div>

    <!-- Content -->
    <ng-container *ngIf="!isLoading && !errorMessage">
      <!-- Welcome Section -->
      <div class="welcome-section">
        <h1>Welcome to Admin Dashboard</h1>
        <p>Monitor and manage your MoneyWise application from here</p>
      </div>

      <!-- Stats Overview -->
      <div class="stats-section">
        <div class="section-header">
          <h2><i class="fas fa-chart-line"></i> System Overview</h2>
          <p>Real-time statistics and metrics</p>
        </div>
        
        <div class="stats-grid">
          <div class="stat-card user-stat">
            <div class="stat-icon">
              <i class="fas fa-users"></i>
            </div>
            <div class="stat-content">
              <h3>Total Users</h3>
              <h2>{{ totalUsers }}</h2>
              <p class="stat-trend">
                <i class="fas fa-user-plus"></i> Active accounts
              </p>
            </div>
          </div>
          
          <div class="stat-card expense-stat">
            <div class="stat-icon">
              <i class="fas fa-receipt"></i>
            </div>
            <div class="stat-content">
              <h3>Total Expenses</h3>
              <h2>{{ totalExpenses }}</h2>
              <p class="stat-trend">
                <i class="fas fa-file-invoice"></i> All transactions
              </p>
            </div>
          </div>
          
          <div class="stat-card amount-stat">
            <div class="stat-icon">
              <i class="fas fa-rupee-sign"></i>
            </div>
            <div class="stat-content">
              <h3>Total Amount</h3>
              <h2>₹ {{ totalExpenseAmount | number:'1.2-2' }}</h2>
              <p class="stat-trend">
                <i class="fas fa-money-bill-wave"></i> Total tracked
              </p>
            </div>
          </div>
          
          <div class="stat-card avg-stat">
            <div class="stat-icon">
              <i class="fas fa-calculator"></i>
            </div>
            <div class="stat-content">
              <h3>Avg. per User</h3>
              <h2>₹ {{ getAverageExpense() | number:'1.2-2' }}</h2>
              <p class="stat-trend">
                <i class="fas fa-chart-pie"></i> Average spending
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Admin Actions -->
      <div class="actions-section">
        <div class="section-header">
          <h2><i class="fas fa-cogs"></i> Management Tools</h2>
          <p>Quick access to administrative functions</p>
        </div>
        
        <div class="actions-grid">
          <div class="action-card user-management" (click)="goToUsers()">
            <div class="action-icon">
              <i class="fas fa-user-cog"></i>
            </div>
            <div class="action-content">
              <h3>User Management</h3>
              <p>View, edit, and manage all user accounts</p>
              <span class="action-count">{{ totalUsers }} users</span>
            </div>
            <div class="action-arrow">
              <i class="fas fa-arrow-right"></i>
            </div>
          </div>
          
          <div class="action-card category-management" (click)="goToCategories()">
            <div class="action-icon">
              <i class="fas fa-tags"></i>
            </div>
            <div class="action-content">
              <h3>Category Management</h3>
              <p>Manage expense categories and settings</p>
              <span class="action-count">Customize categories</span>
            </div>
            <div class="action-arrow">
              <i class="fas fa-arrow-right"></i>
            </div>
          </div>
          
          <div class="action-card expense-management" (click)="goToExpenses()">
            <div class="action-icon">
              <i class="fas fa-file-invoice-dollar"></i>
            </div>
            <div class="action-content">
              <h3>Expense Reports</h3>
              <p>View detailed expense reports and analytics</p>
              <span class="action-count">{{ totalExpenses }} expenses</span>
            </div>
            <div class="action-arrow">
              <i class="fas fa-arrow-right"></i>
            </div>
          </div>
          
          <div class="action-card ai-analytics-card" (click)="goToAIAnalytics()">
            <div class="action-icon">
              <i class="fas fa-brain"></i>
            </div>
            <div class="action-content">
              <h3>AI Analytics</h3>
              <p>Advanced AI-powered insights and predictions</p>
              <span class="action-count badge-new">Powered by AI</span>
            </div>
            <div class="action-arrow">
              <i class="fas fa-arrow-right"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="activity-section">
        <div class="section-header">
          <h2><i class="fas fa-history"></i> Recent Activity</h2>
          <p>Latest system events and user actions</p>
        </div>
        
        <div class="activity-card">
          <div class="activity-list">
            <div class="activity-item" *ngFor="let user of recentUsers">
              <div class="activity-icon success">
                <i class="fas fa-user-plus"></i>
              </div>
              <div class="activity-details">
                <h4>New User Registration</h4>
                <p>{{ user.name }} ({{ user.email }}) joined</p>
                <span class="activity-time">{{ user.createdAt | date:'medium' }}</span>
              </div>
            </div>
            
            <div class="activity-item" *ngFor="let expense of recentExpenses">
              <div class="activity-icon warning">
                <i class="fas fa-money-bill-wave"></i>
              </div>
              <div class="activity-details">
                <h4>New Expense</h4>
                <p>₹{{ expense.amount }} - {{ expense.title }} ({{ expense.category?.name }})</p>
                <span class="activity-time">{{ expense.date | date:'mediumDate' }}</span>
              </div>
            </div>
            
            <div class="activity-item empty" *ngIf="recentUsers.length === 0 && recentExpenses.length === 0">
              <div class="activity-icon">
                <i class="fas fa-inbox"></i>
              </div>
              <div class="activity-details">
                <p>No recent activity</p>
              </div>
            </div>
          </div>
          
          <div class="activity-stats">
            <div class="stat-box">
              <h4>System Health</h4>
              <div class="health-indicator">
                <div class="health-bar">
                  <div class="health-fill" style="width: 95%"></div>
                </div>
                <span class="health-percent">95%</span>
              </div>
              <p class="health-status">All systems operational</p>
            </div>
            
            <div class="stat-box">
              <h4>Server Status</h4>
              <div class="server-status online">
                <i class="fas fa-circle"></i>
                <span>Online</span>
              </div>
              <p class="server-uptime">Uptime: 99.9%</p>
            </div>
          </div>
        </div>
      </div>
    </ng-container>
  `,
  styles: [`
    .loading-state, .error-state { text-align: center; padding: 3rem; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e0e0e0; border-top: 3px solid #667eea; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 1rem; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.5rem; margin-bottom: 2rem; }
    .stat-card { background: white; border-radius: 16px; padding: 1.5rem; display: flex; align-items: center; gap: 1rem; box-shadow: 0 2px 10px rgba(0,0,0,0.05); }
    .stat-icon { width: 50px; height: 50px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; }
    .user-stat .stat-icon { background: #e3f2fd; color: #1976d2; }
    .expense-stat .stat-icon { background: #e8f5e9; color: #388e3c; }
    .amount-stat .stat-icon { background: #fff3e0; color: #f57c00; }
    .avg-stat .stat-icon { background: #f3e5f5; color: #7b1fa2; }
    .stat-content h3 { margin: 0; font-size: 0.9rem; color: #666; }
    .stat-content h2 { margin: 0.25rem 0; font-size: 1.8rem; color: #333; }
    .actions-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-bottom: 2rem; }
    .action-card { background: white; border-radius: 16px; padding: 1.5rem; display: flex; align-items: center; gap: 1rem; cursor: pointer; transition: all 0.3s ease; box-shadow: 0 2px 10px rgba(0,0,0,0.05); }
    .action-card:hover { transform: translateY(-5px); box-shadow: 0 10px 30px rgba(0,0,0,0.1); }
    .action-icon { width: 50px; height: 50px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; background: #667eea10; color: #667eea; }
    .action-content { flex: 1; }
    .action-content h3 { margin: 0 0 0.25rem; color: #333; }
    .action-content p { margin: 0; color: #666; font-size: 0.85rem; }
    .action-arrow { color: #667eea; }
    .activity-card { background: white; border-radius: 16px; padding: 1.5rem; }
    .activity-list { max-height: 300px; overflow-y: auto; }
    .activity-item { display: flex; gap: 1rem; padding: 0.75rem; border-bottom: 1px solid #f0f0f0; }
    .activity-icon { width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
    .activity-icon.success { background: #e8f5e9; color: #388e3c; }
    .activity-icon.warning { background: #fff3e0; color: #f57c00; }
    .activity-details h4 { margin: 0 0 0.25rem; font-size: 0.95rem; }
    .activity-details p { margin: 0; font-size: 0.85rem; color: #666; }
    .activity-time { font-size: 0.75rem; color: #999; }
    .badge-new { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.7rem; margin-left: 8px; }
  `]
})
export class AdminDashboardComponent implements OnInit {
  totalUsers = 0;
  totalExpenses = 0;
  totalExpenseAmount = 0;
  recentUsers: any[] = [];
  recentExpenses: any[] = [];
  isLoading = true;
  errorMessage = '';

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit() {
    this.loadDashboardStats();
  }

  loadDashboardStats() {
    this.isLoading = true;
    this.http.get<any>('http://localhost:5000/api/admin/stats').subscribe({
      next: (data) => {
        this.totalUsers = data.totalUsers || 0;
        this.totalExpenses = data.totalExpenses || 0;
        this.totalExpenseAmount = data.totalExpenseAmount || 0;
        this.recentUsers = data.recentUsers || [];
        this.recentExpenses = data.recentExpenses || [];
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load dashboard data';
        this.isLoading = false;
      }
    });
  }

  getAverageExpense(): number {
    if (this.totalUsers === 0) return 0;
    return this.totalExpenseAmount / this.totalUsers;
  }

  goToUsers() { this.router.navigate(['/admin/users']); }
  goToCategories() { this.router.navigate(['/admin/categories']); }
  goToExpenses() { this.router.navigate(['/admin/expenses']); }
  goToAIAnalytics() { this.router.navigate(['/admin/ai-analytics']); }
}