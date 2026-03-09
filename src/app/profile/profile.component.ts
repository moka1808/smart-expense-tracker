import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../auth/auth.service'; // Use AuthService instead of direct HTTP

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {

  user: any = {
    name: '',
    email: '',
    phone: '',
    createdAt: '',
    _id: ''
  };
  
  passwordData = { 
    oldPassword: '', 
    newPassword: '' 
  };
  
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadUserProfile();
  }

  loadUserProfile() {
    if (!this.authService.isAuthenticated()) {
      this.errorMessage = 'Please login first';
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    
    this.authService.getUserProfile().subscribe({
      next: (res: any) => {
        this.user = res;
        this.isLoading = false;
        console.log('✅ User profile loaded from MongoDB:', res);
      },
      error: (err) => {
        console.error('❌ Error loading profile:', err);
        this.isLoading = false;
        
        if (err.status === 401 || err.status === 403) {
          this.errorMessage = 'Session expired. Please login again.';
          this.authService.logout();
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        } else {
          this.errorMessage = err.error?.message || 'Failed to load profile. Please try again.';
        }
      }
    });
  }

  updateProfile() {
    if (!this.authService.isAuthenticated()) {
      alert('Please login first');
      return;
    }

    if (!this.user.name || !this.user.email) {
      alert('Name and email are required');
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';

    this.authService.updateProfile({
      name: this.user.name,
      email: this.user.email,
      phone: this.user.phone || ''
    }).subscribe({
      next: (res: any) => {
        this.successMessage = 'Profile updated successfully!';
        this.user = res;
        
        // Update localStorage with new user data
        localStorage.setItem('currentUser', JSON.stringify(res));
        
        console.log('✅ Profile updated in MongoDB:', res);
        
        // Clear success message after 3 seconds
        setTimeout(() => {
          this.successMessage = '';
        }, 3000);
      },
      error: (err) => {
        console.error('❌ Error updating profile:', err);
        this.errorMessage = err.error?.message || 'Failed to update profile. Please try again.';
      }
    });
  }

  changePassword() {
    if (!this.authService.isAuthenticated()) {
      alert('Please login first');
      return;
    }

    if (!this.passwordData.oldPassword || !this.passwordData.newPassword) {
      alert('Please enter both current and new password');
      return;
    }

    if (this.passwordData.newPassword.length < 6) {
      alert('New password must be at least 6 characters long');
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';

    this.authService.changePassword(this.passwordData).subscribe({
      next: (res: any) => {
        this.successMessage = 'Password changed successfully!';
        this.passwordData = { oldPassword: '', newPassword: '' };
        console.log('✅ Password changed');
        
        // Clear success message after 3 seconds
        setTimeout(() => {
          this.successMessage = '';
        }, 3000);
      },
      error: (err) => {
        console.error('❌ Error changing password:', err);
        this.errorMessage = err.error?.message || 'Failed to change password. Please try again.';
      }
    });
  }

  goToDashboard() {
    this.router.navigate(['/user']);
  }

  // Format date for display
  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}