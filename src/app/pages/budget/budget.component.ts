import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BudgetService, BudgetItem, BudgetAlert } from '../../services/budget.service';
import { ExpenseService } from '../../expense/expense.service';
import { CategoryService } from '../../services/category.service';
import { BudgetAlertModalComponent } from '../../shared/budget-alert-modal/budget-alert-modal.component';

interface BudgetView extends BudgetItem {
  spent: number;
  remaining: number;
  percentage: number;
  status: 'safe' | 'warning' | 'exceeded';
}

@Component({
  selector: 'app-budget',
  standalone: true,
  imports: [CommonModule, FormsModule, BudgetAlertModalComponent],
  templateUrl: './budget.component.html',
  styleUrl: './budget.component.css'
})
export class BudgetComponent implements OnInit {
  budgets: BudgetItem[] = [];
  expenses: any[] = [];
  categories: any[] = [];

  selectedMonth = new Date().getMonth() + 1;
  selectedYear = new Date().getFullYear();

  months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' },
    { value: 3, label: 'March' }, { value: 4, label: 'April' },
    { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' },
    { value: 9, label: 'September' }, { value: 10, label: 'October' },
    { value: 11, label: 'November' }, { value: 12, label: 'December' }
  ];

  form: BudgetItem = {
    category: '',
    amount: 0,
    month: this.selectedMonth,
    year: this.selectedYear,
    alertThreshold: 80
  };

  editingId: string | null = null;
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  activeAlerts: BudgetAlert[] = [];

  constructor(
    private budgetService: BudgetService,
    private expenseService: ExpenseService,
    private categoryService: CategoryService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadCategories();
    this.loadData();
  }

  goToDashboard(): void {
    this.router.navigate(['/user']);
  }

  loadCategories(): void {
    this.categoryService.getActiveCategories().subscribe({
      next: (cats) => {
        this.categories = cats || [];
      },
      error: (err) => console.error('Failed to load categories:', err)
    });
  }

  loadData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.budgetService.getBudgets(this.selectedMonth, this.selectedYear).subscribe({
      next: (budgets) => {
        this.budgets = budgets || [];
        this.expenseService.getExpenses().subscribe({
          next: (expenses) => {
            this.expenses = expenses || [];
            this.activeAlerts = this.budgetService.getThresholdAlerts(
              this.budgets,
              this.expenses,
              this.selectedMonth,
              this.selectedYear
            );
            this.isLoading = false;
          },
          error: (err) => {
            console.error('Error loading expenses:', err);
            this.isLoading = false;
          }
        });
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to load budgets';
        this.isLoading = false;
      }
    });
  }

  onPeriodChange(): void {
    this.form.month = this.selectedMonth;
    this.form.year = this.selectedYear;
    this.loadData();
  }

  private getCategoryName(exp: any): string {
    return (exp.category?.name || exp.categoryName || exp.category || 'Other').toString();
  }

  private isExpenseInSelectedPeriod(exp: any): boolean {
    if (!exp.date) return false;
    const d = new Date(exp.date);
    return d.getMonth() + 1 === Number(this.selectedMonth) && d.getFullYear() === Number(this.selectedYear);
  }

  get budgetViews(): BudgetView[] {
    const periodExpenses = this.expenses.filter(e => this.isExpenseInSelectedPeriod(e));

    return this.budgets.map(b => {
      const spent = b.category.toLowerCase() === 'overall monthly'
        ? periodExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
        : periodExpenses
            .filter(e => this.getCategoryName(e).toLowerCase() === b.category.toLowerCase())
            .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

      const amount = Number(b.amount) || 0;
      const remaining = amount - spent;
      const percentage = amount > 0 ? Math.round((spent / amount) * 100) : 0;
      const threshold = b.alertThreshold || 80;
      const status: 'safe' | 'warning' | 'exceeded' =
        percentage > 100 ? 'exceeded' : percentage >= threshold ? 'warning' : 'safe';

      return { ...b, spent, remaining, percentage, status };
    });
  }

  get totalBudgeted(): number {
    return this.budgetViews.reduce((s, b) => s + (Number(b.amount) || 0), 0);
  }

  get totalSpent(): number {
    return this.budgetViews.reduce((s, b) => s + b.spent, 0);
  }

  get totalRemaining(): number {
    return this.totalBudgeted - this.totalSpent;
  }

  get overBudgetCount(): number {
    return this.budgetViews.filter(b => b.status === 'exceeded').length;
  }

  saveBudget(): void {
    if (!this.form.category || !this.form.amount || this.form.amount <= 0) {
      this.errorMessage = 'Please select a category and enter a valid budget amount.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const payload: BudgetItem = {
      category: this.form.category,
      amount: Number(this.form.amount),
      month: Number(this.selectedMonth),
      year: Number(this.selectedYear),
      alertThreshold: Number(this.form.alertThreshold || 80)
    };

    const req$ = this.editingId
      ? this.budgetService.updateBudget(this.editingId, payload)
      : this.budgetService.saveBudget(payload);

    req$.subscribe({
      next: () => {
        this.isSaving = false;
        this.successMessage = this.editingId ? 'Budget updated!' : 'Budget saved!';
        this.resetForm();
        this.loadData();
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = err.error?.message || 'Failed to save budget';
      }
    });
  }

  editBudget(b: BudgetView): void {
    this.editingId = b._id || null;
    this.form = {
      category: b.category,
      amount: b.amount,
      month: b.month,
      year: b.year,
      alertThreshold: b.alertThreshold || 80
    };
    this.errorMessage = '';
    this.successMessage = '';
  }

  deleteBudget(id?: string): void {
    if (!id || !confirm('Delete this budget?')) return;
    this.budgetService.deleteBudget(id).subscribe({
      next: () => {
        this.successMessage = 'Budget deleted.';
        this.loadData();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to delete budget';
      }
    });
  }

  resetForm(): void {
    this.editingId = null;
    this.form = {
      category: '',
      amount: 0,
      month: this.selectedMonth,
      year: this.selectedYear,
      alertThreshold: 80
    };
  }
}
