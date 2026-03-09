// src/app/admin/admin-category/admin-category.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CategoryService } from '../services/category.service';

@Component({
  selector: 'app-admin-category',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-category.component.html',
  styleUrls: ['./admin-category.component.css']
})
export class AdminCategoryComponent implements OnInit {

  categories: any[] = [];
  newCategory = '';
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  currentUser: any = null;

  constructor(
    private categoryService: CategoryService,
    private router: Router
  ) {}

  ngOnInit() {
    this.checkAdminAccess();
    this.loadCategories();
  }

  checkAdminAccess() {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      alert('Please login first');
      this.router.navigate(['/login']);
      return;
    }
    
    try {
      this.currentUser = JSON.parse(userStr);
      if (this.currentUser.role !== 'admin') {
        alert('Access denied. Admin privileges required.');
        this.router.navigate(['/user']);
      }
    } catch (e) {
      this.router.navigate(['/login']);
    }
  }

  loadCategories() {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';
    
    console.log('🔄 Loading categories...');
    
    this.categoryService.getAll().subscribe({
      next: (res) => {
        this.categories = res || [];
        this.isLoading = false;
        console.log('✅ Categories loaded:', this.categories.length);
      },
      error: (err) => {
        console.error('❌ Error loading categories:', err);
        this.errorMessage = this.getErrorMessage(err);
        this.isLoading = false;
      }
    });
  }

  addCategory() {
    if (!this.newCategory.trim()) {
      this.errorMessage = 'Please enter a category name';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.categoryService.add({ name: this.newCategory }).subscribe({
      next: () => {
        this.newCategory = '';
        this.successMessage = 'Category added successfully!';
        this.loadCategories();
      },
      error: (err) => {
        console.error('Error adding category:', err);
        this.errorMessage = err.error?.message || 'Failed to add category';
        this.isLoading = false;
      }
    });
  }

  // ✅ THIS METHOD NAME MUST BE "toggle" to match HTML (click)="toggle(c)"
  toggle(c: any) {
    this.errorMessage = '';
    this.successMessage = '';
    
    this.categoryService.toggle(c._id, !c.active)
      .subscribe({
        next: () => {
          this.successMessage = `Category ${!c.active ? 'activated' : 'deactivated'} successfully`;
          this.loadCategories();
        },
        error: (err) => {
          console.error('Error toggling category:', err);
          this.errorMessage = 'Failed to update category status';
        }
      });
  }

  // ✅ THIS METHOD NAME MUST BE "delete" to match HTML (click)="delete(c._id)"
  delete(id: string) {
    const category = this.categories.find(c => c._id === id);
    const name = category?.name || 'this category';
    
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.categoryService.delete(id)
      .subscribe({
        next: () => {
          this.successMessage = 'Category deleted successfully';
          this.loadCategories();
        },
        error: (err) => {
          console.error('Error deleting category:', err);
          this.errorMessage = err.error?.message || 'Failed to delete category';
        }
      });
  }

  // ✅ HELPER METHODS
  
  getActiveCount(): number {
    return this.categories.filter(cat => cat.active).length;
  }

  getCategoryIcon(categoryName: string): string {
    if (!categoryName) return 'fa-tag';
    
    const icons: Record<string, string> = {
      'food': 'fa-utensils',
      'travel': 'fa-car',
      'shopping': 'fa-shopping-cart',
      'entertainment': 'fa-gamepad',
      'health': 'fa-heartbeat',
      'education': 'fa-graduation-cap',
      'bills': 'fa-file-invoice-dollar',
      'rent': 'fa-home',
      'transport': 'fa-bus',
      'transportation': 'fa-bus',
      'utilities': 'fa-bolt',
      'groceries': 'fa-shopping-basket',
      'restaurant': 'fa-utensils',
      'movie': 'fa-film',
      'medical': 'fa-plus-square',
      'gym': 'fa-dumbbell',
      'internet': 'fa-wifi',
      'phone': 'fa-phone',
      'electricity': 'fa-bolt',
      'water': 'fa-tint',
      'gas': 'fa-fire',
      'insurance': 'fa-shield-alt',
      'tax': 'fa-file-invoice',
      'investment': 'fa-chart-line',
      'salary': 'fa-money-check-alt',
      'gift': 'fa-gift',
      'donation': 'fa-hand-holding-heart',
      'subscription': 'fa-calendar-alt',
      'clothing': 'fa-tshirt'
    };
    
    const lowerName = categoryName.toLowerCase();
    
    for (const [key, icon] of Object.entries(icons)) {
      if (lowerName.includes(key.toLowerCase())) {
        return icon;
      }
    }
    
    return 'fa-tag';
  }

  backToDashboard() {
    this.router.navigate(['/admin']);
  }

  clearMessages() {
    this.errorMessage = '';
    this.successMessage = '';
  }

  private getErrorMessage(err: any): string {
    if (err.status === 401) {
      return 'Unauthorized. Please login again.';
    } else if (err.status === 403) {
      return 'Access denied. Admin privileges required.';
    } else if (err.status === 404) {
      return 'Categories endpoint not found. Please check backend.';
    } else if (err.status === 500) {
      return 'Server error. Please try again later.';
    } else {
      return 'Failed to load categories. Please check console for details.';
    }
  }
}