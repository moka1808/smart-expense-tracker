import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CategoryService } from '../services/category.service';

@Component({
  selector: 'app-admin-category',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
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
  
  // Edit mode properties for PUT
  editMode = false;
  editCategoryId = '';
  editCategoryName = '';
  editCategoryActive = false;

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
    
    this.categoryService.getAll().subscribe({
      next: (res) => {
        this.categories = res || [];
        this.isLoading = false;
      },
      error: (err) => {
        console.error('❌ Error loading categories:', err);
        this.errorMessage = this.getErrorMessage(err);
        this.isLoading = false;
      }
    });
  }

  // POST - Add new category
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
        this.successMessage = '✅ Category added successfully! (POST)';
        this.loadCategories();
      },
      error: (err) => {
        console.error('Error adding category:', err);
        this.errorMessage = err.error?.message || 'Failed to add category';
        this.isLoading = false;
      }
    });
  }

  // PUT - Open edit modal
  openEditModal(category: any) {
    this.editMode = true;
    this.editCategoryId = category._id;
    this.editCategoryName = category.name;
    this.editCategoryActive = category.active;
  }

  // PUT - Execute full update
  updateCategory() {
    if (!this.editCategoryName.trim()) {
      this.errorMessage = 'Please enter a category name';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const updateData = {
      name: this.editCategoryName,
      active: this.editCategoryActive
    };

    this.categoryService.update(this.editCategoryId, updateData).subscribe({
      next: () => {
        this.cancelEdit();
        this.successMessage = '✅ Category updated successfully! (PUT)';
        this.loadCategories();
      },
      error: (err) => {
        console.error('Error updating category:', err);
        this.errorMessage = err.error?.message || 'Failed to update category';
        this.isLoading = false;
      }
    });
  }

  // PATCH - Toggle status
  toggleStatus(category: any) {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.categoryService.patch(category._id, { active: !category.active }).subscribe({
      next: () => {
        this.successMessage = `✅ Category ${!category.active ? 'activated' : 'deactivated'} successfully! (PATCH)`;
        this.loadCategories();
      },
      error: (err) => {
        console.error('Error toggling category:', err);
        this.errorMessage = err.error?.message || 'Failed to update category status';
        this.isLoading = false;
      }
    });
  }

  // DELETE - Remove category
  deleteCategory(id: string) {
    const category = this.categories.find(c => c._id === id);
    const name = category?.name || 'this category';
    
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.categoryService.delete(id).subscribe({
      next: () => {
        this.successMessage = '✅ Category deleted successfully! (DELETE)';
        this.loadCategories();
      },
      error: (err) => {
        console.error('Error deleting category:', err);
        this.errorMessage = err.error?.message || 'Failed to delete category';
      }
    });
  }

  // Cancel edit mode
  cancelEdit() {
    this.editMode = false;
    this.editCategoryId = '';
    this.editCategoryName = '';
    this.editCategoryActive = false;
  }

  // Helper Methods
  getActiveCount(): number {
    return this.categories.filter(cat => cat.active).length;
  }

  getInactiveCount(): number {
    return this.categories.filter(cat => !cat.active).length;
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
    if (err.status === 401) return 'Unauthorized. Please login again.';
    if (err.status === 403) return 'Access denied. Admin privileges required.';
    if (err.status === 404) return 'Categories endpoint not found. Please check backend.';
    if (err.status === 500) return 'Server error. Please try again later.';
    return 'Failed to load categories. Please check console for details.';
  }
}