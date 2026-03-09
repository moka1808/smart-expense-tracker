import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { ExpenseService } from './expense.service';
import { CategoryService } from '../services/category.service';
import { IncomeService } from '../services/income.service'; // Add this import
import { MonthlyIncomeService } from './monthly-income.service';

@Component({
  selector: 'app-expense',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './expense.component.html',
  styleUrls: ['./expense.component.css']
})
export class ExpenseComponent implements OnInit {
  isBrowser = false;
  user: any = {};
  expenses: any[] = [];
  income = 0;
  isEdit = false;
  editIndex: number | null = null;
  categories: any[] = [];

  expense = {
    title: '',
    amount: '',
    category: '',
    date: ''
  };

  constructor(
    private expenseService: ExpenseService,
    private categoryService: CategoryService,
    private monthlyIncomeService: MonthlyIncomeService,
    private incomeService: IncomeService, // Add this
    private router: Router,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (!this.isBrowser) return;

    const userStr = localStorage.getItem('currentUser');
    this.user = userStr ? JSON.parse(userStr) : {};
    this.income = Number(localStorage.getItem('income')) || 0;

    if (!this.user?._id) {
      this.router.navigate(['/login']);
      return;
    }
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadExpenses();
    this.checkMonthlyIncome();
  }

  loadCategories(): void {
    console.log('🔄 Loading active categories for user...');
    
    this.categoryService.getActiveCategories().subscribe({
      next: (res: any) => {
        this.categories = res || [];
        console.log('✅ Categories loaded:', this.categories.length);
      },
      error: (err: any) => {
        console.error('❌ Category load error:', err);
      }
    });
  }

  checkMonthlyIncome(): void {
    console.log('🔍 Checking monthly income...');
    // Your existing code...
  }

  saveIncome(): void {
    // Save to localStorage
    localStorage.setItem('income', String(this.income));
    
    // Save to backend with month information
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    
    const incomeData = {
      amount: this.income,
      year: currentYear,
      month: currentMonth,
      source: 'Monthly Income'
    };
    
    this.incomeService.setMonthlyIncome(incomeData).subscribe({
      next: (res) => {
        console.log('✅ Income saved to backend:', res);
        
        // Also save month-specific to localStorage as backup
        const incomeKey = `income-${currentYear}-${currentMonth}`;
        localStorage.setItem(incomeKey, String(this.income));
        
        alert(`✅ Income of ₹${this.income} saved for ${currentDate.toLocaleString('default', { month: 'long' })} ${currentYear}`);
      },
      error: (err) => {
        console.error('❌ Error saving income to backend:', err);
        alert('⚠️ Income saved locally only. Server error occurred.');
      }
    });
  }

  loadExpenses(): void {
    console.log('=== LOAD EXPENSES START ===');
    
    const token = localStorage.getItem('token');
    
    if (!token || token === 'null' || token === 'undefined') {
      console.error('❌ No token found! Redirecting to login...');
      alert('Please login again');
      this.router.navigate(['/login']);
      return;
    }
    
    this.expenseService.getExpenses().subscribe({
      next: (res: any) => {
        console.log('✅ Expenses loaded:', res);
        
        // Process each expense to extract category name
        this.expenses = res.map((expense: any) => {
          let categoryName = '';
          let categoryId = '';
          
          // Check if category is populated by backend
          if (expense.category && typeof expense.category === 'object' && expense.category.name) {
            // Backend populated with category object
            categoryName = expense.category.name;
            categoryId = expense.category._id;
          } else if (expense.category && typeof expense.category === 'string') {
            // Category is just an ID string
            categoryId = expense.category;
            // Find category name from local categories array
            const found = this.categories.find(c => c._id === expense.category);
            categoryName = found ? found.name : expense.category;
          } else {
            categoryName = 'Uncategorized';
            categoryId = expense.category || '';
          }
          
          // Return enhanced expense object
          return {
            ...expense,
            categoryName: categoryName,
            categoryId: categoryId,
            displayCategory: categoryName
          };
        });
        
        console.log('Processed expenses:', this.expenses);
      },
      error: (err: any) => {
        console.error('❌ Error loading expenses:', err);
        
        if (err.status === 401 || err.status === 403) {
          alert('Session expired. Please login again.');
          this.router.navigate(['/login']);
        }
      }
    });
  }

  saveExpense(): void {
    if (
      !this.expense.title ||
      !this.expense.amount ||
      !this.expense.category ||
      !this.expense.date
    ) {
      alert('All fields are required');
      return;
    }

    const payload = {
      title: this.expense.title,
      amount: this.expense.amount,
      category: this.expense.category,
      date: this.expense.date
    };

    if (this.isEdit && this.editIndex !== null) {
      const id = this.expenses[this.editIndex]._id;
      this.expenseService.updateExpense(id, payload).subscribe({
        next: () => {
          this.resetForm();
          this.loadExpenses();
        },
        error: (err: any) => {
          console.error('Update error:', err);
          alert('Error updating expense');
        }
      });
    } else {
      this.expenseService.addExpense(payload).subscribe({
        next: () => {
          this.resetForm();
          this.loadExpenses();
        },
        error: (err: any) => {
          console.error('Add error:', err);
          alert('Error adding expense');
        }
      });
    }
  }

  editExpense(index: number): void {
    const expense = this.expenses[index];
    this.expense = {
      title: expense.title,
      amount: expense.amount,
      category: expense.categoryId || expense.category || '',
      date: expense.date
    };
    this.isEdit = true;
    this.editIndex = index;
  }

  deleteExpense(index: number): void {
    if (!confirm('Are you sure?')) return;

    const id = this.expenses[index]._id;
    this.expenseService.deleteExpense(id).subscribe({
      next: () => this.loadExpenses(),
      error: (err: any) => console.error('Delete error:', err)
    });
  }

  resetForm(): void {
    this.expense = {
      title: '',
      amount: '',
      category: '',
      date: ''
    };
    this.isEdit = false;
    this.editIndex = null;
  }

  back(): void {
    this.router.navigate(['/user']);
  }

  getTotalAmount(): number {
    return this.expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  }

  getCategoryDisplay(expense: any): string {
    return expense.categoryName || expense.displayCategory || expense.category || 'Unknown';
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
      'miscellaneous': 'fa-question-circle',
      'mobile': 'fa-wifi',
      'internet': 'fa-wifi',
      'personal': 'fa-user',
      'pets': 'fa-paw',
      'rent': 'fa-home',
      'shopping': 'fa-shopping-cart',
      'transportation': 'fa-bus',
      'travel': 'fa-plane',
      'education': 'fa-graduation-cap'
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
}