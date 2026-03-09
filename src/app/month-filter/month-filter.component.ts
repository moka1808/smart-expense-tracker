import { Component, EventEmitter, Output, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-month-filter',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="month-filter">
      <button class="nav-btn" (click)="previousMonth()" [disabled]="isPreviousDisabled()">
        <i class="fas fa-chevron-left"></i>
      </button>
      
      <div class="current-month">
        <h3>{{ currentMonthName }} {{ currentYear }}</h3>
        <p class="month-stats" *ngIf="totalExpenses !== undefined">
          Total: ₹ {{ totalExpenses | number:'1.2-2' }}
        </p>
      </div>
      
      <button class="nav-btn" (click)="nextMonth()" [disabled]="isNextDisabled()">
        <i class="fas fa-chevron-right"></i>
      </button>
    </div>
  `,
  styles: [`
    .month-filter {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: white;
      padding: 1rem 2rem;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      margin-bottom: 2rem;
    }
    
    .nav-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: none;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      cursor: pointer;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .nav-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
    }
    
    .nav-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      background: #ccc;
    }
    
    .current-month {
      text-align: center;
    }
    
    .current-month h3 {
      font-size: 1.5rem;
      margin: 0;
      color: #333;
    }
    
    .month-stats {
      margin: 0.25rem 0 0;
      color: #667eea;
      font-size: 1rem;
      font-weight: 600;
    }
  `]
})
export class MonthFilterComponent {
  @Output() monthChange = new EventEmitter<{month: number, year: number, monthName: string}>();
  @Input() totalExpenses: number = 0;
  
  currentDate = new Date();
  currentMonth = this.currentDate.getMonth();
  currentYear = this.currentDate.getFullYear();
  
  get currentMonthName(): string {
    return this.currentDate.toLocaleString('default', { month: 'long' });
  }
  
  previousMonth() {
    this.currentDate.setMonth(this.currentDate.getMonth() - 1);
    this.currentMonth = this.currentDate.getMonth();
    this.currentYear = this.currentDate.getFullYear();
    this.emitChange();
  }
  
  nextMonth() {
    const nextDate = new Date(this.currentDate);
    nextDate.setMonth(nextDate.getMonth() + 1);
    
    // Don't allow future months
    if (nextDate <= new Date()) {
      this.currentDate.setMonth(this.currentDate.getMonth() + 1);
      this.currentMonth = this.currentDate.getMonth();
      this.currentYear = this.currentDate.getFullYear();
      this.emitChange();
    }
  }
  
  isPreviousDisabled(): boolean {
    // Disable if we're at the earliest expense date (optional)
    return false;
  }
  
  isNextDisabled(): boolean {
    const nextDate = new Date(this.currentDate);
    nextDate.setMonth(nextDate.getMonth() + 1);
    return nextDate > new Date();
  }
  
  private emitChange() {
    this.monthChange.emit({
      month: this.currentMonth + 1,
      year: this.currentYear,
      monthName: this.currentMonthName
    });
  }
}