import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';


@Component({
  selector: 'app-all-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './all-expenses.component.html',
  styleUrls: ['./all-expenses.component.css']
})
export class AllExpensesComponent implements OnInit {
  expenses: any[] = [];
  filteredExpenses: any[] = [];
  categories: any[] = [];
  isLoading = true;
  
  // Filters
  searchTerm = '';
  selectedCategory = '';
  startDate = '';
  endDate = '';
  
  // Pagination
  currentPage = 1;
  itemsPerPage = 10;
  totalPages = 1;

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.loadExpenses();
    this.loadCategories();
  }

  loadExpenses() {
    this.isLoading = true;
    this.http.get<any[]>('http://localhost:5000/api/admin/expenses').subscribe({
      next: (data) => {
        this.expenses = data;
        this.applyFilters();
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading expenses:', err);
        this.isLoading = false;
      }
    });
  }

  loadCategories() {
    this.http.get<any[]>('http://localhost:5000/api/admin/categories').subscribe({
      next: (data) => {
        this.categories = data;
      },
      error: (err) => console.error('Error loading categories:', err)
    });
  }

  applyFilters() {
    let filtered = [...this.expenses];
    
    // Search by title
    if (this.searchTerm) {
      filtered = filtered.filter(e => 
        e.title?.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }
    
    // Filter by category
    if (this.selectedCategory) {
      filtered = filtered.filter(e => 
        e.category?.name === this.selectedCategory
      );
    }
    
    // Filter by date range
    if (this.startDate) {
      filtered = filtered.filter(e => e.date >= this.startDate);
    }
    if (this.endDate) {
      filtered = filtered.filter(e => e.date <= this.endDate);
    }
    
    this.filteredExpenses = filtered;
    this.totalPages = Math.ceil(this.filteredExpenses.length / this.itemsPerPage);
    this.currentPage = 1;
  }

  resetFilters() {
    this.searchTerm = '';
    this.selectedCategory = '';
    this.startDate = '';
    this.endDate = '';
    this.applyFilters();
  }

  get paginatedExpenses() {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.filteredExpenses.slice(start, end);
  }

  get totalAmount() {
    return this.filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  }

  get averageAmount() {
    if (this.filteredExpenses.length === 0) return 0;
    return this.totalAmount / this.filteredExpenses.length;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  deleteExpense(id: string) {
    if (confirm('Are you sure you want to delete this expense?')) {
      this.http.delete(`http://localhost:5000/api/admin/expense/${id}`).subscribe({
        next: () => {
          this.loadExpenses();
        },
        error: (err) => console.error('Error deleting expense:', err)
      });
    }
  }

  getCategoryIcon(categoryName: string): string {
    const icons: Record<string, string> = {
      'Food': 'fa-utensils',
      'Entertainment': 'fa-gamepad',
      'Shopping': 'fa-shopping-cart',
      'Travel': 'fa-plane',
      'Transportation': 'fa-bus',
      'Bills': 'fa-file-invoice-dollar',
      'Healthcare': 'fa-heartbeat',
      'Education': 'fa-graduation-cap',
      'Rent': 'fa-home',
      'Personal Care': 'fa-user',
      'Pets': 'fa-paw',
      'Miscellaneous': 'fa-tag'
    };
    return icons[categoryName] || 'fa-tag';
  }
}