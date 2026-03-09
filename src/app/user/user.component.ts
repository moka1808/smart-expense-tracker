import {
  Component,
  Inject,
  PLATFORM_ID,
  AfterViewInit,
  ViewChild,
  OnInit
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartType } from 'chart.js';
import { ExpenseService } from '../expense/expense.service';
import { CategoryService } from '../services/category.service';
import { IncomeService } from '../services/income.service';
import { MonthFilterComponent } from '../month-filter/month-filter.component';
import { InsightsComponent } from '../insights/insights.component'; // ADD THIS IMPORT
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [CommonModule, RouterLink, BaseChartDirective, FormsModule, MonthFilterComponent, InsightsComponent], // ADD InsightsComponent HERE
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.css']
})
export class UserComponent implements OnInit, AfterViewInit {

  @ViewChild(BaseChartDirective) chart?: BaseChartDirective;

  isBrowser = false;

  user: any = {
    name: '',
    email: ''
  };
  expenses: any[] = [];
  filteredExpenses: any[] = [];
  categories: any[] = [];

  totalIncome = 0;
  totalExpense = 0;
  balance = 0;
  currentDate = new Date();

  // Filter fields
  searchText = '';
  selectedCategory = '';
  selectedMonth = '';

  // Monthly tracking properties
  selectedMonthNumber: number = new Date().getMonth() + 1;
  selectedYear: number = new Date().getFullYear();
  selectedMonthName: string = new Date().toLocaleString('default', { month: 'long' });
  monthlyExpenses: any[] = [];
  monthlyTotal: number = 0;
  monthlyIncome: number = 0;
  monthlyIncomes: any[] = [];
  
  // Default income amount (set this to your monthly income)
  defaultMonthlyIncome: number = 50000; // Change this to your actual monthly income

  // Chart types
  pieChartType: ChartType = 'pie';
  barChartType: ChartType = 'bar';
  lineChartType: ChartType = 'line';

  pieChartData: ChartData<'pie'> = {
    labels: [],
    datasets: [{ data: [] }]
  };

  barChartData: ChartData<'bar'> = {
    labels: [],
    datasets: [{ label: 'Monthly Expenses', data: [] }]
  };

  lineChartData: ChartData<'line'> = {
    labels: [],
    datasets: [
      {
        label: 'Expense Trend',
        data: [],
        fill: false,
        tension: 0.4
      }
    ]
  };

  isLoading = true;
  errorMessage = '';

  constructor(
    private router: Router,
    private expenseService: ExpenseService,
    private categoryService: CategoryService,
    private incomeService: IncomeService,
    private http: HttpClient,
    private authService: AuthService,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit() {
    console.log('=== DASHBOARD INIT ===');
    
    if (!this.isBrowser) {
      console.log('Not in browser, skipping');
      return;
    }

    // Check authentication
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('currentUser');
    
    if (!token || !user) {
      console.error('❌ Missing auth data!');
      this.router.navigate(['/login']);
      return;
    }
    
    // Parse user data
    try {
      this.user = JSON.parse(user);
      console.log('✅ User loaded:', this.user.name);
    } catch (e) {
      console.error('❌ Error parsing user:', e);
      this.router.navigate(['/login']);
      return;
    }
    
    console.log('✅ Dashboard ready, loading data...');
    
    // Load data
    this.loadCategories();
    this.loadAllMonthlyIncomes();
  }

  ngAfterViewInit() {}

  loadCategories() {
    console.log('🔄 Loading categories for dashboard...');
    
    this.categoryService.getActiveCategories().subscribe({
      next: (res: any) => {
        this.categories = res || [];
        console.log('✅ Categories loaded:', this.categories.length);
        this.loadExpenses();
      },
      error: (err: any) => {
        console.error('❌ Category load error:', err);
        this.loadExpenses();
      }
    });
  }

  loadAllMonthlyIncomes() {
    this.incomeService.getAllIncomes().subscribe({
      next: (res: any[]) => {
        this.monthlyIncomes = res || [];
        console.log('✅ Monthly incomes loaded:', this.monthlyIncomes.length);
        
        // Calculate total income from all months
        this.calculateTotalIncome();
        this.loadMonthlyIncome();
      },
      error: (err) => {
        console.error('❌ Error loading monthly incomes:', err);
        this.calculateTotalIncome(); // Calculate using defaults
        this.loadMonthlyIncome();
      }
    });
  }

  calculateTotalIncome() {
  console.log('💰 Calculating total income...');
  
  // Get the monthly income amount (from localStorage or default)
  const monthlyIncomeAmount = Number(localStorage.getItem('income')) || this.defaultMonthlyIncome;
  console.log('Monthly income amount:', monthlyIncomeAmount);
  
  // Get all unique months from expenses
  const uniqueMonths = new Set();
  
  this.expenses.forEach(expense => {
    if (expense.date) {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      uniqueMonths.add(monthKey);
    }
  });
  
  console.log('Unique months found:', Array.from(uniqueMonths));
  
  // Count how many months have expenses
  const numberOfMonths = uniqueMonths.size;
  console.log('Number of months with expenses:', numberOfMonths);
  
  // Calculate total income (monthly income × number of months)
  // If no expenses, at least show 1 month's income
  const monthsToUse = numberOfMonths > 0 ? numberOfMonths : 1;
  this.totalIncome = monthlyIncomeAmount * monthsToUse;
  
  console.log(`💰 Total Income = ${monthlyIncomeAmount} × ${monthsToUse} = ${this.totalIncome}`);
}
  loadExpenses() {
    console.log('📊 Loading expenses via service...');
    this.isLoading = true;
    this.errorMessage = '';
    
    this.expenseService.getExpenses().subscribe({
      next: (res: any) => {
        console.log('✅ Expenses loaded successfully:', res);
        
        // Process expenses to get category names
        this.expenses = this.processExpenses(res || []);
        this.filteredExpenses = [...this.expenses];
        
        // Filter for current month
        this.filterExpensesByMonth();
        
        // Recalculate total income with expenses data
        this.calculateTotalIncome();
        
        this.updateDashboard();
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('❌ Error loading expenses:', err);
        this.isLoading = false;
        this.errorMessage = 'Failed to load expenses. Please try again.';
      }
    });
  }

  processExpenses(expenses: any[]): any[] {
    return expenses.map((expense: any) => {
      let categoryName = '';
      let categoryId = '';
      
      if (expense.category && typeof expense.category === 'object' && expense.category.name) {
        categoryName = expense.category.name;
        categoryId = expense.category._id;
      } else if (expense.category && typeof expense.category === 'string') {
        categoryId = expense.category;
        const found = this.categories.find(c => c._id === expense.category);
        categoryName = found ? found.name : expense.category;
      } else {
        categoryName = 'Uncategorized';
        categoryId = expense.category || '';
      }
      
      return {
        ...expense,
        categoryName: categoryName,
        categoryId: categoryId,
        displayCategory: categoryName
      };
    });
  }

  onMonthChange(event: {month: number, year: number, monthName: string}) {
    this.selectedMonthNumber = event.month;
    this.selectedYear = event.year;
    this.selectedMonthName = event.monthName;
    
    this.filterExpensesByMonth();
    this.loadMonthlyIncome();
  }

  filterExpensesByMonth() {
    this.monthlyExpenses = this.expenses.filter(e => {
      const expenseDate = new Date(e.date);
      return expenseDate.getMonth() + 1 === this.selectedMonthNumber && 
             expenseDate.getFullYear() === this.selectedYear;
    });
    
    this.monthlyTotal = this.monthlyExpenses.reduce(
      (sum, e) => sum + Number(e.amount || 0), 0
    );
  }

  loadMonthlyIncome() {
    // Get default income from localStorage or use preset
    const defaultIncome = Number(localStorage.getItem('income')) || this.defaultMonthlyIncome;
    
    // First check localStorage for month-specific income
    const incomeKey = `income-${this.selectedYear}-${this.selectedMonthNumber}`;
    const localMonthIncome = localStorage.getItem(incomeKey);
    
    if (localMonthIncome) {
      // Use month-specific income from localStorage
      this.monthlyIncome = Number(localMonthIncome);
      console.log('💰 Monthly income from localStorage (month-specific):', this.monthlyIncome);
    } 
    // If it's a past month, use the default income (same as current month)
    else if (this.selectedYear < new Date().getFullYear() || 
             (this.selectedYear === new Date().getFullYear() && this.selectedMonthNumber < new Date().getMonth() + 1)) {
      this.monthlyIncome = defaultIncome;
      console.log('💰 Past month - using default income:', this.monthlyIncome);
    }
    // For current month, check if we have stored income
    else if (this.selectedMonthNumber === new Date().getMonth() + 1 && this.selectedYear === new Date().getFullYear()) {
      // Use general income for current month
      this.monthlyIncome = defaultIncome;
      console.log('💰 Current month - using default income:', this.monthlyIncome);
    } else {
      // Try to find in stored incomes from backend
      const found = this.monthlyIncomes.find(
        i => i.year === this.selectedYear && i.month === this.selectedMonthNumber
      );
      
      if (found) {
        this.monthlyIncome = found.amount;
        console.log('💰 Monthly income from backend:', this.monthlyIncome);
      } else {
        // Fetch from API as last resort
        this.incomeService.getMonthlyIncome(this.selectedYear, this.selectedMonthNumber).subscribe({
          next: (res: any) => {
            this.monthlyIncome = res.amount || defaultIncome;
            console.log('💰 Monthly income from API:', this.monthlyIncome);
          },
          error: (err) => {
            console.error('Error loading monthly income:', err);
            this.monthlyIncome = defaultIncome;
          }
        });
      }
    }
  }

  getMonthlySavings(): number {
    return this.monthlyIncome - this.monthlyTotal;
  }

  getExpensePercentage(): number {
    if (this.monthlyIncome === 0) return 0;
    return (this.monthlyTotal / this.monthlyIncome) * 100;
  }

  getSavingsPercentage(): number {
    if (this.monthlyIncome === 0) return 0;
    return ((this.monthlyIncome - this.monthlyTotal) / this.monthlyIncome) * 100;
  }

  getDailyAverage(): number {
    const daysInMonth = new Date(this.selectedYear, this.selectedMonthNumber, 0).getDate();
    return this.monthlyTotal / daysInMonth;
  }

  getTopCategories(limit: number = 5): any[] {
    const breakdown: any = {};
    
    this.monthlyExpenses.forEach(e => {
      const catName = e.categoryName || e.displayCategory || 'Uncategorized';
      breakdown[catName] = (breakdown[catName] || 0) + Number(e.amount || 0);
    });
    
    return Object.entries(breakdown)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a: any, b: any) => b.amount - a.amount)
      .slice(0, limit);
  }

  applyFilters() {
    this.filteredExpenses = this.expenses.filter(e => {
      const matchesTitle = e.title.toLowerCase().includes(this.searchText.toLowerCase());
      const matchesCategory = !this.selectedCategory || 
        (e.categoryName === this.selectedCategory);
      const matchesMonth = !this.selectedMonth || 
        new Date(e.date).toISOString().slice(0, 7) === this.selectedMonth;

      return matchesTitle && matchesCategory && matchesMonth;
    });

    this.updateDashboard();
  }

  resetFilters() {
    this.searchText = '';
    this.selectedCategory = '';
    this.selectedMonth = '';
    this.filteredExpenses = [...this.expenses];
    this.updateDashboard();
  }

  updateDashboard() {
    this.calculateSummary();
    this.preparePieChart();
    this.prepareBarChart();
    this.prepareLineChart();

    setTimeout(() => {
      this.chart?.update();
    });
  }

  calculateSummary() {
    this.totalExpense = this.filteredExpenses.reduce(
      (sum, e) => sum + Number(e.amount || 0), 0
    );
    this.balance = this.totalIncome - this.totalExpense;
  }

  preparePieChart() {
    const map: any = {};
    this.filteredExpenses.forEach(e => {
      const catName = e.categoryName || e.displayCategory || e.category || 'Uncategorized';
      map[catName] = (map[catName] || 0) + Number(e.amount || 0);
    });

    this.pieChartData = {
      labels: Object.keys(map),
      datasets: [{ data: Object.values(map) }]
    };
  }

  prepareBarChart() {
    const map: any = {};
    this.filteredExpenses.forEach(e => {
      const month = new Date(e.date)
        .toLocaleString('default', { month: 'short' });
      map[month] = (map[month] || 0) + Number(e.amount || 0);
    });

    this.barChartData = {
      labels: Object.keys(map),
      datasets: [{ label: 'Monthly Expenses', data: Object.values(map) }]
    };
  }

  prepareLineChart() {
    const map: any = {};
    this.filteredExpenses.forEach(e => {
      const date = new Date(e.date).toISOString().slice(0, 10);
      map[date] = (map[date] || 0) + Number(e.amount || 0);
    });

    const sortedDates = Object.keys(map).sort();

    this.lineChartData = {
      labels: sortedDates,
      datasets: [
        {
          label: 'Expense Trend',
          data: sortedDates.map(d => map[d]),
          fill: false,
          tension: 0.4
        }
      ]
    };
  }

  getCategoryIcon(categoryInput: any): string {
    let categoryName = '';
    
    if (typeof categoryInput === 'object' && categoryInput !== null) {
      categoryName = categoryInput.name || '';
    } else if (typeof categoryInput === 'string') {
      const found = this.categories.find(c => c._id === categoryInput);
      categoryName = found ? found.name : categoryInput;
    }
    
    const lowerName = (categoryName || '').toLowerCase();
    
    const icons: Record<string, string> = {
      'food': 'fa-utensils',
      'entertainment': 'fa-gamepad',
      'medical': 'fa-plus-square',
      'mobile': 'fa-wifi',
      'internet': 'fa-wifi',
      'personal': 'fa-user',
      'pets': 'fa-paw',
      'rent': 'fa-home',
      'shopping': 'fa-shopping-cart',
      'transportation': 'fa-bus',
      'travel': 'fa-plane',
      'education': 'fa-graduation-cap',
      'health': 'fa-heartbeat',
      'bills': 'fa-file-invoice-dollar',
      'utilities': 'fa-bolt',
      'groceries': 'fa-shopping-basket',
      'movie': 'fa-film',
      'gym': 'fa-dumbbell',
      'phone': 'fa-phone',
      'electricity': 'fa-bolt',
      'insurance': 'fa-shield-alt',
      'salary': 'fa-money-check-alt',
      'gift': 'fa-gift',
      'donation': 'fa-hand-holding-heart',
      'subscription': 'fa-calendar-alt',
      'clothing': 'fa-tshirt'
    };
    
    for (const [key, icon] of Object.entries(icons)) {
      if (lowerName.includes(key)) {
        return icon;
      }
    }
    
    return 'fa-tag';
  }

  getCategoryClass(categoryInput: any): string {
    let categoryName = '';
    
    if (typeof categoryInput === 'object' && categoryInput !== null) {
      categoryName = categoryInput.name || '';
    } else if (typeof categoryInput === 'string') {
      const found = this.categories.find(c => c._id === categoryInput);
      categoryName = found ? found.name : categoryInput;
    }
    
    return (categoryName || 'unknown')
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
  }

  downloadPDF() {
    const doc = new jsPDF();
    doc.text(`Expense Report - ${this.selectedMonthName} ${this.selectedYear}`, 14, 15);

    const tableData = this.monthlyExpenses.map(e => [
      e.title,
      e.categoryName || e.displayCategory || e.category || 'Unknown',
      `₹ ${e.amount}`,
      new Date(e.date).toLocaleDateString()
    ]);

    autoTable(doc, {
      head: [['Title', 'Category', 'Amount', 'Date']],
      body: tableData,
      startY: 25
    });

    const finalY = (doc as any).lastAutoTable.finalY || 25;
    doc.text(`Monthly Summary:`, 14, finalY + 10);
    doc.text(`Total Expenses: ₹ ${this.monthlyTotal}`, 14, finalY + 20);
    doc.text(`Monthly Income: ₹ ${this.monthlyIncome}`, 14, finalY + 30);
    doc.text(`Savings: ₹ ${this.getMonthlySavings()}`, 14, finalY + 40);

    doc.save(`Expense_Report_${this.selectedMonthName}_${this.selectedYear}.pdf`);
  }

  downloadExcel() {
    const summary: any = {};
    this.monthlyExpenses.forEach(e => {
      const catName = e.categoryName || e.displayCategory || e.category || 'Unknown';
      summary[catName] = (summary[catName] || 0) + Number(e.amount || 0);
    });

    const excelData = Object.keys(summary).map(cat => ({
      Category: cat,
      Amount: summary[cat]
    }));

    excelData.push({ Category: 'TOTAL', Amount: this.monthlyTotal });
    excelData.push({ Category: 'MONTHLY INCOME', Amount: this.monthlyIncome });
    excelData.push({ Category: 'SAVINGS', Amount: this.getMonthlySavings() });

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `${this.selectedMonthName} Summary`);

    const excelBuffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array'
    });

    const blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });

    FileSaver.saveAs(blob, `Expense_Report_${this.selectedMonthName}_${this.selectedYear}.xlsx`);
  }

  logout() {
    this.authService.logout();
  }
}