import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { CategoryService } from '../services/category.service';
import { IncomeService } from '../services/income.service';
import { VoiceAIService, VoiceParsedExpense } from '../services/voice-ai.service';
import { userStorageKey } from '../services/user-storage';
import { ExpenseService } from './expense.service';
import { MonthlyIncomeService } from './monthly-income.service';
import { BudgetService, BudgetAlert } from '../services/budget.service';
import { BudgetAlertModalComponent } from '../shared/budget-alert-modal/budget-alert-modal.component';

@Component({
  selector: 'app-expense',
  standalone: true,
  imports: [CommonModule, FormsModule, BudgetAlertModalComponent],
  templateUrl: './expense.component.html',
  styleUrls: ['./expense.component.css']
})
export class ExpenseComponent implements OnInit, OnDestroy {
  isBrowser = false;
  user: any = {};
  expenses: any[] = [];
  income = 0;
  isEdit = false;
  editIndex: number | null = null;
  categories: any[] = [];
  budgetAlerts: BudgetAlert[] = [];

  // Voice AI properties
  isListening = false;
  voiceSupported = true;
  voiceError = '';
  showExamples = false;
  voiceConfidence = 0;
  voiceFilled = {
    title: false,
    amount: false,
    category: false,
    date: false
  };

  expense = {
    title: '',
    amount: '',
    category: '',
    date: ''
  };

  private voiceSubscription!: Subscription;
  private errorSubscription!: Subscription;
  private listeningSubscription!: Subscription;

  constructor(
    private expenseService: ExpenseService,
    private categoryService: CategoryService,
    private monthlyIncomeService: MonthlyIncomeService,
    private incomeService: IncomeService,
    private voiceAIService: VoiceAIService,
    private budgetService: BudgetService,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (!this.isBrowser) return;

    const userStr = localStorage.getItem('currentUser');
    this.user = userStr ? JSON.parse(userStr) : {};
    this.income = Number(localStorage.getItem(userStorageKey('income'))) || 0;

    if (!this.user?._id) {
      this.router.navigate(['/login']);
      return;
    }

    // Check if browser supports voice recognition
    this.voiceSupported = !!(window as any).SpeechRecognition || 
                         !!(window as any).webkitSpeechRecognition;
  }

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.loadCategories();
    this.loadExpenses();
    this.checkMonthlyIncome();
    this.initVoiceAI();
  }

  ngOnDestroy(): void {
    if (this.voiceSubscription) {
      this.voiceSubscription.unsubscribe();
    }
    if (this.errorSubscription) {
      this.errorSubscription.unsubscribe();
    }
    if (this.listeningSubscription) {
      this.listeningSubscription.unsubscribe();
    }
    if (this.isListening) {
      this.voiceAIService.stopListening();
    }
  }

  initVoiceAI(): void {
    this.voiceSubscription = this.voiceAIService.onCommand().subscribe({
      next: (parsed: VoiceParsedExpense) => {
        console.log('✅ Voice parsed:', parsed);
        this.applyVoiceToForm(parsed);
      }
    });

    this.errorSubscription = this.voiceAIService.onError().subscribe({
      next: (error: string) => {
        this.voiceError = error;
        setTimeout(() => this.voiceError = '', 3000);
      }
    });

    this.listeningSubscription = this.voiceAIService.onListeningState().subscribe({
      next: (listening: boolean) => {
        this.isListening = listening;
      }
    });
  }

  toggleVoiceRecognition(): void {
    if (this.isListening) {
      this.voiceAIService.stopListening();
      this.showExamples = false;
    } else {
      this.voiceAIService.startListening();
      this.showExamples = true;
      setTimeout(() => this.showExamples = false, 5000);
    }
  }

  applyVoiceToForm(parsed: VoiceParsedExpense): void {
    this.voiceFilled = {
      title: false,
      amount: false,
      category: false,
      date: false
    };

    this.voiceConfidence = Math.round(parsed.confidence);

    if (parsed.title && parsed.title.trim()) {
      this.expense.title = parsed.title;
      this.voiceFilled.title = true;
      this.highlightField('title-input');
    }

    if (parsed.amount > 0) {
      this.expense.amount = parsed.amount.toString();
      this.voiceFilled.amount = true;
      this.highlightField('amount-input');
    }

    if (parsed.category && this.categories.length > 0) {
      const matchedCategoryId = this.voiceAIService.matchCategoryWithUserCategories(parsed.category, this.categories);
      if (matchedCategoryId) {
        this.expense.category = matchedCategoryId;
        this.voiceFilled.category = true;
        this.highlightField('category-select');
      }
    }

    if (parsed.dateString) {
      this.expense.date = parsed.dateString;
      this.voiceFilled.date = true;
      this.highlightField('date-input');
    }

    if (parsed.confidence > 80 && 
        this.expense.title && 
        this.expense.amount && 
        this.expense.category && 
        this.expense.date) {
      
      setTimeout(() => {
        if (confirm(`🎯 AI detected expense with ${this.voiceConfidence}% confidence!\n\nTitle: ${this.expense.title}\nAmount: ₹${this.expense.amount}\nDate: ${this.expense.date}\n\nSave this expense?`)) {
          this.saveExpense();
        }
      }, 500);
    }
  }

  highlightField(fieldId: string): void {
    const element = document.getElementById(fieldId);
    if (element) {
      element.classList.add('voice-highlight');
      setTimeout(() => {
        element.classList.remove('voice-highlight');
      }, 1000);
    }
  }

  loadCategories(): void {
    console.log('🔄 Loading active categories for user...');
    
    this.categoryService.getActiveCategories().subscribe({
      next: (res: any) => {
        // Check if we got categories from API
        if (res && res.length > 0) {
          this.categories = res;
          console.log('✅ Categories loaded from API:', this.categories.length);
          console.log('📋 Categories:', this.categories.map(c => c.name));
        } else {
          // Use fallback categories
          this.setFallbackCategories();
          console.log('⚠️ No categories from API, using fallback');
        }
        
        // Force change detection
        this.categories = [...this.categories];
      },
      error: (err: any) => {
        console.error('❌ Category load error:', err);
        console.error('Status:', err.status);
        console.error('Message:', err.message);
        
        // Show error message
        this.voiceError = 'Failed to load categories. Using default categories.';
        setTimeout(() => this.voiceError = '', 4000);
        
        // Set fallback categories
        this.setFallbackCategories();
      }
    });
  }

  // Fallback categories in case API fails
  private setFallbackCategories(): void {
    this.categories = [
      { _id: '1', name: 'Food' },
      { _id: '2', name: 'Entertainment' },
      { _id: '3', name: 'Shopping' },
      { _id: '4', name: 'Travel' },
      { _id: '5', name: 'Transportation' },
      { _id: '6', name: 'Bills' },
      { _id: '7', name: 'Healthcare' },
      { _id: '8', name: 'Education' },
      { _id: '9', name: 'Rent' },
      { _id: '10', name: 'Personal Care' },
      { _id: '11', name: 'Pets' },
      { _id: '12', name: 'Miscellaneous' }
    ];
    console.log('📋 Using fallback categories:', this.categories.length);
  }

  checkMonthlyIncome(): void {
    console.log('🔍 Checking monthly income...');
  }

  saveIncome(): void {
    localStorage.setItem(userStorageKey('income'), String(this.income));
    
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
        const incomeKey = userStorageKey(`income-${currentYear}-${currentMonth}`);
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
        
        this.expenses = res.map((expense: any) => {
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
      const targetDate = payload.date;
      this.expenseService.updateExpense(id, payload).subscribe({
        next: () => {
          this.resetForm();
          this.loadExpenses();
          this.checkBudgetAlerts(targetDate);
        },
        error: (err: any) => {
          console.error('Update error:', err);
          alert('Error updating expense');
        }
      });
    } else {
      const targetDate = payload.date;
      this.expenseService.addExpense(payload).subscribe({
        next: () => {
          this.resetForm();
          this.loadExpenses();
          this.checkBudgetAlerts(targetDate);
        },
        error: (err: any) => {
          console.error('Add error:', err);
          alert('Error adding expense');
        }
      });
    }
  }

  private checkBudgetAlerts(dateStr: string): void {
    const d = dateStr ? new Date(dateStr) : new Date();
    const month = d.getMonth() + 1;
    const year = d.getFullYear();

    this.budgetService.getBudgets(month, year).subscribe({
      next: (budgets) => {
        if (!budgets || budgets.length === 0) return;
        this.expenseService.getExpenses().subscribe({
          next: (expenses) => {
            this.budgetAlerts = this.budgetService.getThresholdAlerts(budgets, expenses || [], month, year);
          }
        });
      }
    });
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
    this.voiceConfidence = 0;
    this.voiceFilled = {
      title: false,
      amount: false,
      category: false,
      date: false
    };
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