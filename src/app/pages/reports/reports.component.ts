import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ExpenseService } from '../../expense/expense.service';
import { IncomeService } from '../../services/income.service';
import { CategoryService } from '../../services/category.service';
import { jsPDF } from 'jspdf';

interface ReportRow {
  type: 'expense' | 'income';
  title: string;
  category: string;
  date: string;
  amount: number;
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css'
})
export class ReportsComponent implements OnInit {
  expenses: any[] = [];
  incomes: any[] = [];
  categories: any[] = [];

  startDate = '';
  endDate = '';
  selectedCategory = '';
  selectedType: 'all' | 'expense' | 'income' = 'all';

  isLoading = false;
  errorMessage = '';

  constructor(
    private expenseService: ExpenseService,
    private incomeService: IncomeService,
    private categoryService: CategoryService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadReportData();
  }

  goToDashboard(): void {
    this.router.navigate(['/user']);
  }

  loadReportData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.categoryService.getActiveCategories().subscribe({
      next: (cats) => (this.categories = cats || []),
      error: () => {}
    });

    this.expenseService.getExpenses().subscribe({
      next: (expenses) => {
        this.expenses = expenses || [];
        this.incomeService.getIncomeEntries().subscribe({
          next: (incomes) => {
            this.incomes = incomes || [];
            this.isLoading = false;
          },
          error: () => {
            this.incomes = [];
            this.isLoading = false;
          }
        });
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to load report data';
        this.isLoading = false;
      }
    });
  }

  private normalizeDate(dateVal: any): string {
    if (!dateVal) return '';
    return String(dateVal).split('T')[0];
  }

  get combinedRows(): ReportRow[] {
    const expRows: ReportRow[] = this.expenses.map(e => ({
      type: 'expense',
      title: e.title || 'Expense',
      category: e.category?.name || e.categoryName || e.category || 'Other',
      date: this.normalizeDate(e.date),
      amount: Number(e.amount) || 0
    }));

    const incRows: ReportRow[] = this.incomes.map(i => ({
      type: 'income',
      title: i.title || 'Income',
      category: i.category || 'Income',
      date: this.normalizeDate(i.date),
      amount: Number(i.amount) || 0
    }));

    return [...expRows, ...incRows]
      .filter(row => {
        if (this.selectedType !== 'all' && row.type !== this.selectedType) return false;
        if (this.selectedCategory && row.category.toLowerCase() !== this.selectedCategory.toLowerCase()) return false;
        if (this.startDate && row.date < this.startDate) return false;
        if (this.endDate && row.date > this.endDate) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  get totalIncome(): number {
    return this.combinedRows
      .filter(r => r.type === 'income')
      .reduce((s, r) => s + r.amount, 0);
  }

  get totalExpenses(): number {
    return this.combinedRows
      .filter(r => r.type === 'expense')
      .reduce((s, r) => s + r.amount, 0);
  }

  get netSavings(): number {
    return this.totalIncome - this.totalExpenses;
  }

  get savingsRate(): number {
    if (this.totalIncome <= 0) return 0;
    return Math.round((this.netSavings / this.totalIncome) * 100);
  }

  get expenseBreakdown(): { category: string; amount: number; percent: number }[] {
    const map = new Map<string, number>();
    for (const r of this.combinedRows) {
      if (r.type !== 'expense') continue;
      map.set(r.category, (map.get(r.category) || 0) + r.amount);
    }
    const total = this.totalExpenses || 1;
    return Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percent: Math.round((amount / total) * 100)
      }))
      .sort((a, b) => b.amount - a.amount);
  }

  resetFilters(): void {
    this.startDate = '';
    this.endDate = '';
    this.selectedCategory = '';
    this.selectedType = 'all';
  }

  downloadCSV(): void {
    const headers = ['Type', 'Title', 'Category', 'Date', 'Amount'];
    const lines = [
      headers.join(','),
      ...this.combinedRows.map(r =>
        [r.type, `"${r.title.replace(/"/g, '""')}"`, `"${r.category}"`, r.date, r.amount].join(',')
      )
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moneywise-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  downloadPDF(): void {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('MoneyWise Financial Report', 14, 20);
    doc.setFontSize(11);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 28);
    doc.text(`Total Income: INR ${this.totalIncome.toFixed(2)}`, 14, 38);
    doc.text(`Total Expenses: INR ${this.totalExpenses.toFixed(2)}`, 14, 45);
    doc.text(`Net Savings: INR ${this.netSavings.toFixed(2)} (${this.savingsRate}%)`, 14, 52);

    let y = 65;
    doc.setFontSize(10);
    doc.text('Type | Date | Category | Title | Amount', 14, y);
    y += 7;

    for (const row of this.combinedRows.slice(0, 35)) {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(`${row.type.toUpperCase()} | ${row.date} | ${row.category} | ${row.title.slice(0, 24)} | INR ${row.amount}`, 14, y);
      y += 6;
    }

    doc.save(`moneywise-report-${new Date().toISOString().split('T')[0]}.pdf`);
  }
}
