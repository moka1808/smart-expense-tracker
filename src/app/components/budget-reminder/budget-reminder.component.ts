// frontend/src/app/components/budget-reminder/budget-reminder.component.ts

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-budget-reminder',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './budget-reminder.component.html',
  styleUrls: ['./budget-reminder.component.css']
})
export class BudgetReminderComponent implements OnInit, OnDestroy {
  alerts: any[] = [];
  private interval: any;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit() {
    this.checkBudgetStatus();
    // Check every 60 seconds
    this.interval = setInterval(() => this.checkBudgetStatus(), 60000);
  }

  ngOnDestroy() {
    if (this.interval) clearInterval(this.interval);
  }

  getAuthHeaders() {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  checkBudgetStatus() {
    this.http.get('http://localhost:5000/api/budget/status', {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: (res: any) => {
        if (res.alerts && res.alerts.length > 0) {
          this.alerts = res.alerts;
        }
      },
      error: (err) => console.error('Error checking budget:', err)
    });
  }

  dismissAll() {
    this.alerts = [];
  }

  goToExpenses(category: string) {
    this.router.navigate(['/expense']);
  }
}