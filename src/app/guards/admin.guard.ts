// src/app/admin.guard.ts
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(): boolean {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('currentUser');
    
    console.log('🔐 AdminGuard checking...');
    console.log('- Token exists:', !!token);
    console.log('- User exists:', !!userStr);
    
    if (!token || !userStr) {
      console.log('❌ No auth data');
      this.router.navigate(['/login']);
      return false;
    }
    
    try {
      const user = JSON.parse(userStr);
      console.log('- User role:', user.role);
      
      if (user.role === 'admin') {
        console.log('✅ Admin access granted');
        return true;
      } else {
        console.log('❌ Not an admin');
        this.router.navigate(['/user']);
        return false;
      }
    } catch (e) {
      console.error('Error parsing user:', e);
      this.router.navigate(['/login']);
      return false;
    }
  }
}