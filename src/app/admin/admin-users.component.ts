import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.css']
})
export class AdminUsersComponent implements OnInit {
  
  users: any[] = [];
  isLoading = true;
  errorMessage = '';
  currentUser: any = null;
  currentPage = 1;
  pageSize = 10;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.checkAdminAccess();
    this.loadUsers();
  }

  checkAdminAccess() {
    this.currentUser = this.authService.getCurrentUser();
    
    if (!this.currentUser) {
      alert('Please login first');
      this.router.navigate(['/login']);
      return;
    }
    
    if (this.currentUser.role !== 'admin') {
      alert('Access denied. Admin privileges required.');
      this.router.navigate(['/user']);
      return;
    }
    
    console.log('👤 Admin user:', this.currentUser.name, 'Role:', this.currentUser.role);
  }

  loadUsers() {
    this.isLoading = true;
    this.errorMessage = '';
    
    console.log('📤 Fetching users from /api/users...');
    
    // Using AuthService method instead of direct HTTP call
    this.authService.getAllUsers().subscribe({
      next: (res) => {
        this.users = res || [];
        this.isLoading = false;
        console.log('✅ Users loaded:', this.users.length);
      },
      error: (err) => {
        console.error('❌ Error loading users:', err);
        this.errorMessage = this.getErrorMessage(err);
        this.isLoading = false;
      }
    });
  }

  toggleStatus(user: any) {
    if (!confirm(`Are you sure you want to ${user.active ? 'deactivate' : 'activate'} this user?`)) {
      return;
    }

    // Using AuthService method
    this.authService.toggleUserStatus(user._id, !user.active).subscribe({
      next: () => {
        alert(`User ${!user.active ? 'activated' : 'deactivated'} successfully`);
        this.loadUsers();
      },
      error: (err) => {
        console.error('Error toggling user:', err);
        alert('Failed to update user status');
      }
    });
  }

  deleteUser(id: string) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    // Using AuthService method
    this.authService.deleteUser(id).subscribe({
      next: () => {
        alert('User deleted successfully');
        this.loadUsers();
      },
      error: (err) => {
        console.error('Error deleting user:', err);
        alert('Failed to delete user');
      }
    });
  }

  getActiveUsers(): number {
    return this.users.filter(user => user.active).length;
  }

  back() {
    this.router.navigate(['/admin']);
  }

  // Helper to get user-friendly error messages
  private getErrorMessage(err: any): string {
    if (err.status === 401) {
      return 'Unauthorized. Please login again.';
    } else if (err.status === 403) {
      return 'Access denied. Admin privileges required.';
    } else if (err.status === 404) {
      return 'Users endpoint not found. Please check backend.';
    } else if (err.status === 500) {
      return 'Server error. Please try again later.';
    } else {
      return 'Failed to load users. Please check console for details.';
    }
  }

  // Helper methods for UI
  getUserIcon(role: string): string {
    return role === 'admin' ? 'fa-user-shield' : 'fa-user';
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  // Debug function
  debugLocalStorage() {
    console.log('🔍 localStorage debug:');
    console.log('Token:', localStorage.getItem('token'));
    console.log('User:', localStorage.getItem('currentUser'));
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.users.length / this.pageSize));
  }

  get paginatedUsers(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.users.slice(start, start + this.pageSize);
  }

  prevPage(): void {
    if (this.currentPage > 1) this.currentPage--;
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) this.currentPage++;
  }

  exportUsers(): void {
    const headers = ['Name', 'Email', 'Role', 'Active', 'Created'];
    const rows = this.users.map(u => [
      `"${(u.name || '').replace(/"/g, '""')}"`,
      `"${u.email || ''}"`,
      u.role || 'user',
      u.active ? 'Active' : 'Inactive',
      u.createdAt ? new Date(u.createdAt).toISOString().split('T')[0] : ''
    ].join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  bulkDeactivate(): void {
    const activeNonAdmins = this.users.filter(u => u.active && u.role !== 'admin');
    if (activeNonAdmins.length === 0) {
      alert('No active non-admin users to deactivate.');
      return;
    }
    if (!confirm(`Deactivate all ${activeNonAdmins.length} active user(s)?`)) return;

    let remaining = activeNonAdmins.length;
    activeNonAdmins.forEach(u => {
      this.authService.toggleUserStatus(u._id, false).subscribe({
        next: () => {
          remaining--;
          if (remaining === 0) this.loadUsers();
        },
        error: () => {
          remaining--;
          if (remaining === 0) this.loadUsers();
        }
      });
    });
  }

  generateReport(): void {
    this.router.navigate(['/admin/expenses']);
  }
}