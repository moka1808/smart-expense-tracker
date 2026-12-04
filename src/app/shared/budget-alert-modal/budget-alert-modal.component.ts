import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { BudgetAlert } from '../../services/budget.service';

@Component({
  selector: 'app-budget-alert-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="alert-backdrop" *ngIf="alerts.length > 0" (click)="close.emit()">
      <div class="alert-modal" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div class="icon-badge" [class.exceeded]="hasExceeded">
            <i class="fas fa-exclamation-triangle"></i>
          </div>
          <div>
            <h3>Budget Limit Alert</h3>
            <p>The following categories have reached your spending limit</p>
          </div>
          <button class="close-x" (click)="close.emit()">&times;</button>
        </div>

        <div class="alert-items">
          <div class="alert-row" *ngFor="let a of alerts" [ngClass]="a.level">
            <div class="row-info">
              <strong>{{ a.category }}</strong>
              <span>Spent ₹{{ a.spent | number:'1.2-2' }} of ₹{{ a.limit | number:'1.2-2' }}</span>
            </div>
            <span class="pct-pill" [ngClass]="a.level">
              {{ a.percentage }}% {{ a.level === 'exceeded' ? 'Limit Reached!' : 'Warning' }}
            </span>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-secondary" (click)="goToBudget()">Manage Budgets</button>
          <button class="btn-primary" (click)="close.emit()">Got it</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .alert-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      padding: 16px;
    }
    .alert-modal {
      background: #fff;
      border-radius: 14px;
      max-width: 480px;
      width: 100%;
      padding: 22px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
    }
    .modal-header {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 16px;
    }
    .modal-header h3 { margin: 0 0 4px; color: #0f172a; }
    .modal-header p { margin: 0; color: #64748b; font-size: 0.9rem; }
    .icon-badge {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background: #fef3c7;
      color: #d97706;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      flex-shrink: 0;
    }
    .icon-badge.exceeded { background: #fee2e2; color: #dc2626; }
    .close-x {
      margin-left: auto;
      background: none;
      border: none;
      font-size: 1.5rem;
      cursor: pointer;
      color: #64748b;
    }
    .alert-items { display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px; }
    .alert-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      border-radius: 10px;
      background: #fffbeb;
      border: 1px solid #fde68a;
      gap: 10px;
    }
    .alert-row.exceeded { background: #fef2f2; border-color: #fecaca; }
    .row-info { display: flex; flex-direction: column; gap: 2px; }
    .row-info span { font-size: 0.85rem; color: #475569; }
    .pct-pill {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      background: #fef3c7;
      color: #b45309;
      white-space: nowrap;
    }
    .pct-pill.exceeded { background: #fee2e2; color: #b91c1c; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; }
    .btn-primary {
      background: #4f46e5;
      color: #fff;
      border: none;
      padding: 9px 18px;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 600;
    }
    .btn-secondary {
      background: #f1f5f9;
      color: #1e293b;
      border: 1px solid #cbd5e1;
      padding: 9px 14px;
      border-radius: 8px;
      cursor: pointer;
    }
  `]
})
export class BudgetAlertModalComponent {
  @Input() alerts: BudgetAlert[] = [];
  @Output() close = new EventEmitter<void>();

  constructor(private router: Router) {}

  get hasExceeded(): boolean {
    return this.alerts.some(a => a.level === 'exceeded');
  }

  goToBudget(): void {
    this.close.emit();
    this.router.navigate(['/budget']);
  }
}
