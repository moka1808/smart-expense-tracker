import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule,RouterLink],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent {

  isBrowser = false;

  totalUsers = 0;
  totalExpenses = 0;
  totalExpenseAmount = 0;

  constructor(
    private http: HttpClient,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (!this.isBrowser) return;

    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');

    // 🔒 simple admin check (guard later)
    if (user.role !== 'admin') {
      this.router.navigate(['/login']);
      return;
    }

    this.loadDashboardStats();
  }
goToUsers() {
  this.router.navigate(['/admin/users']);
}
  loadDashboardStats() {
    // 🔹 TOTAL USERS
    this.http.get<any[]>('http://localhost:5000/api/admin/users')
      .subscribe(users => {
        this.totalUsers = users.length;
      });

    // 🔹 TOTAL EXPENSES
    this.http.get<any[]>('http://localhost:5000/api/admin/expenses')
      .subscribe(expenses => {
        this.totalExpenses = expenses.length;
        this.totalExpenseAmount = expenses.reduce(
          (sum, e) => sum + Number(e.amount), 0
        );
      });
  }
goCategory() {
  this.router.navigate(['/admin/categories']);
}
getAverageExpense(): number {
    if (this.totalUsers === 0) return 0;
    return this.totalExpenseAmount / this.totalUsers;
  }

  logout() {
    localStorage.clear();
    this.router.navigate(['/login']);
  }
}
