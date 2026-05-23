import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin-profile.component.html',
  styleUrls: ['./admin-profile.component.css']
})
export class AdminProfileComponent implements OnInit {
  
  admin = {
    _id: '',
    name: '',
    email: '',
    phone: '',
    role: '',
    active: true,
    createdAt: ''
  };
  
  stats = {
    totalUsers: 0,
    totalAdmins: 0,
    activeUsers: 0,
    totalExpenses: 0,
    totalExpenseAmount: 0
  };
  
  isEditing = false;
  isChangingPassword = false;
  isLoading = false;
  successMessage = '';
  errorMessage = '';
  
  passwordData = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  };
  
  constructor(
    private http: HttpClient,
    private router: Router
  ) {}
  
  ngOnInit() {
    this.checkAdminAccess();
    this.loadProfile();
    this.loadStats();
  }
  
  checkAdminAccess() {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      this.router.navigate(['/login']);
      return;
    }
    
    const user = JSON.parse(userStr);
    if (user.role !== 'admin') {
      this.router.navigate(['/user']);
    }
  }
  
  getAuthHeaders() {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }
  
  loadProfile() {
    this.isLoading = true;
    
    this.http.get('http://localhost:5000/api/admin/profile', {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: (res: any) => {
        this.admin = res;
        this.isLoading = false;
        console.log('Admin profile loaded:', this.admin);
      },
      error: (err) => {
        console.error('Error loading profile:', err);
        this.errorMessage = 'Failed to load profile';
        this.isLoading = false;
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }
  
  loadStats() {
    this.http.get('http://localhost:5000/api/admin/stats', {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: (res: any) => {
        this.stats = res;
      },
      error: (err) => {
        console.error('Error loading stats:', err);
      }
    });
  }
  
  saveProfile() {
    this.isLoading = true;
    this.successMessage = '';
    this.errorMessage = '';
    
    this.http.put('http://localhost:5000/api/admin/profile', this.admin, {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: (res: any) => {
        this.admin = res;
        this.isEditing = false;
        this.isLoading = false;
        this.successMessage = 'Profile updated successfully!';
        
        // Update localStorage
        const userStr = localStorage.getItem('currentUser');
        if (userStr) {
          const user = JSON.parse(userStr);
          user.name = this.admin.name;
          user.email = this.admin.email;
          user.phone = this.admin.phone;
          localStorage.setItem('currentUser', JSON.stringify(user));
        }
        
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        console.error('Error updating profile:', err);
        this.errorMessage = err.error?.message || 'Failed to update profile';
        this.isLoading = false;
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }
  
  changePassword() {
    if (this.passwordData.newPassword !== this.passwordData.confirmPassword) {
      this.errorMessage = 'New passwords do not match';
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }
    
    if (this.passwordData.newPassword.length < 6) {
      this.errorMessage = 'Password must be at least 6 characters';
      setTimeout(() => this.errorMessage = '', 3000);
      return;
    }
    
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';
    
    this.http.put('http://localhost:5000/api/admin/change-password', {
      oldPassword: this.passwordData.oldPassword,
      newPassword: this.passwordData.newPassword
    }, {
      headers: this.getAuthHeaders()
    }).subscribe({
      next: (res: any) => {
        this.isChangingPassword = false;
        this.isLoading = false;
        this.successMessage = 'Password changed successfully!';
        this.passwordData = { oldPassword: '', newPassword: '', confirmPassword: '' };
        
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        console.error('Error changing password:', err);
        this.errorMessage = err.error?.message || 'Failed to change password';
        this.isLoading = false;
        setTimeout(() => this.errorMessage = '', 3000);
      }
    });
  }
  
  cancelEdit() {
    this.isEditing = false;
    this.loadProfile();
  }
  
  cancelPassword() {
    this.isChangingPassword = false;
    this.passwordData = { oldPassword: '', newPassword: '', confirmPassword: '' };
  }
  
  formatDate(date: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
  
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    this.router.navigate(['/login']);
  }
}