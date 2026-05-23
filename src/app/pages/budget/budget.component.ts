// frontend/src/app/pages/budget/budget.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';  // ✅ ADD THIS IMPORT

@Component({
  selector: 'app-budget',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './budget.component.html',
  styleUrls: ['./budget.component.css']
})
export class BudgetComponent implements OnInit {
  
  categories: any[] = [];
  budgets: any[] = [];
  alerts: any[] = [];
  isLoading = false;
  successMessage = '';
  errorMessage = '';
  
  newBudget = {
    categoryId: '',
    categoryName: '',
    amount: null
  };

  constructor(
    private http: HttpClient,
    private router: Router  // ✅ ADD THIS
  ) {}

  ngOnInit() {
    this.loadCategories();
    this.loadBudgets();
    this.checkAlerts();
  }

  getAuthHeaders() {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  loadCategories() {
    this.http.get('http://localhost:5000/api/categories/active', {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: (res: any) => {
        this.categories = res;
        console.log('✅ Categories loaded:', this.categories.length);
      },
      error: (err) => console.error('❌ Error loading categories:', err)
    });
  }

  loadBudgets() {
    this.http.get('http://localhost:5000/api/budget', {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: (res: any) => {
        this.budgets = res;
        console.log('✅ Budgets loaded:', this.budgets.length);
      },
      error: (err) => console.error('❌ Error loading budgets:', err)
    });
  }

  checkAlerts() {
    console.log('🔍 Checking budget alerts...');
    
    this.http.get('http://localhost:5000/api/budget/status', {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: (res: any) => {
        this.alerts = res.alerts || [];
        console.log('✅ Alerts response:', res);
        console.log('📢 Alerts count:', this.alerts.length);
      },
      error: (err) => {
        console.error('❌ Error checking alerts:', err);
      }
    });
  }

  onCategoryChange(event: any) {
    const selectedId = event.target.value;
    const selected = this.categories.find(c => c._id === selectedId);
    if (selected) {
      this.newBudget.categoryName = selected.name;
    }
  }

  setBudget() {
    if (!this.newBudget.categoryId || !this.newBudget.amount || this.newBudget.amount <= 0) {
      this.errorMessage = 'Please select category and enter valid amount';
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    console.log('📤 Setting budget:', this.newBudget);

    this.http.post('http://localhost:5000/api/budget', this.newBudget, {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: () => {
        this.successMessage = 'Budget set successfully!';
        this.newBudget = { categoryId: '', categoryName: '', amount: null };
        this.loadBudgets();
        this.checkAlerts();
        this.isLoading = false;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        console.error('❌ Error setting budget:', err);
        this.errorMessage = err.error?.message || 'Failed to set budget';
        this.isLoading = false;
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }

  deleteBudget(id: string) {
    if (confirm('Are you sure you want to delete this budget?')) {
      this.http.delete(`http://localhost:5000/api/budget/${id}`, {
        headers: this.getAuthHeaders()
      }).subscribe({
        next: () => {
          this.loadBudgets();
          this.checkAlerts();
        },
        error: (err) => console.error('❌ Error deleting budget:', err)
      });
    }
  }

  // ✅ ADD THIS METHOD
  getTotalBudget(): number {
    return this.budgets.reduce((sum, b) => sum + (b.amount || 0), 0);
  }

  // ✅ ADD THIS METHOD
  goToExpenses(category: string) {
    this.router.navigate(['/expense']);
  }
}