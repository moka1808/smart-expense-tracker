import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private api = 'http://localhost:5000/api/auth';
  private usersApi = 'http://localhost:5000/api/users';
  private isBrowser: boolean;

  constructor(
    public http: HttpClient,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  // ========== LOGIN & OTP ==========
  
  login(data: any): Observable<any> {
    console.log('📤 Login request to:', this.api + '/login');
    return this.http.post(`${this.api}/login`, data);
  }

  verifyOtp(data: any): Observable<any> {
    console.log('📤 OTP Verification request:', data);
    
    return this.http.post<any>(`${this.api}/verify-otp`, data).pipe(
      tap((res: any) => {
        console.log('📥 OTP Verification RAW Response:', JSON.stringify(res));
        
        // Check if response has required fields
        if (res && res.success === true && res.token && res.user) {
          console.log('✅ OTP Verification SUCCESS - All conditions met');
          console.log('👤 User role:', res.user.role);
          
          // 1. Save to localStorage (only in browser)
          if (this.isBrowser) {
            localStorage.setItem('token', res.token);
            localStorage.setItem('currentUser', JSON.stringify(res.user));
            
            console.log('💾 Saved to localStorage:');
            console.log('- Token:', res.token.substring(0, 30) + '...');
            console.log('- User:', res.user.name, res.user.email, 'Role:', res.user.role);
            
            // 2. Verify storage
            const savedToken = localStorage.getItem('token');
            const savedUser = localStorage.getItem('currentUser');
            console.log('🔍 localStorage verification:');
            console.log('- Token exists:', !!savedToken);
            console.log('- User exists:', !!savedUser);
            
            // 3. Clear any old data
            sessionStorage.clear();
          }
          
          // 4. NAVIGATE BASED ON USER ROLE
          console.log('🔄 Checking user role for navigation...');
          setTimeout(() => {
            const targetRoute = res.user.role === 'admin' ? '/admin' : '/user';
            console.log(`📍 Navigating to ${targetRoute} (Role: ${res.user.role})`);
            
            this.router.navigate([targetRoute]).then(navSuccess => {
              console.log('📍 Navigation result:', navSuccess ? 'SUCCESS' : 'FAILED');
              if (!navSuccess) {
                console.error('❌ Navigation failed! Falling back to /user');
                this.router.navigate(['/user']);
              }
            }).catch(err => {
              console.error('❌ Navigation error:', err);
              this.router.navigate(['/user']);
            });
          }, 500);
        } else {
          console.error('❌ OTP verification FAILED - Missing required fields:');
          console.error('- Success:', res?.success);
          console.error('- Has token:', !!res?.token);
          console.error('- Has user:', !!res?.user);
          console.error('- Full response:', res);
        }
      })
    );
  }

  register(data: any): Observable<any> {
    return this.http.post(`${this.api}/register`, data);
  }

  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.api}/forgot-password`, { email });
  }

  resetPassword(data: { email: string; otp: string; newPassword: string }): Observable<any> {
    return this.http.post(`${this.api}/reset-password`, data);
  }

  // ========== PROFILE METHODS ==========
  
  updateProfile(data: any): Observable<any> {
    return this.http.put(`${this.usersApi}/profile`, data, {
      headers: this.getAuthHeaders()
    });
  }

  changePassword(data: any): Observable<any> {
    return this.http.put(`${this.usersApi}/change-password`, data, {
      headers: this.getAuthHeaders()
    });
  }

  getUserProfile(): Observable<any> {
    return this.http.get(`${this.usersApi}/profile`, {
      headers: this.getAuthHeaders()
    });
  }

  // ========== ADMIN USER MANAGEMENT ==========
  
  getAllUsers(): Observable<any[]> {
    console.log('📤 Getting all users (admin)...');
    return this.http.get<any[]>(`${this.usersApi}`, {
      headers: this.getAuthHeaders()
    });
  }
  
  toggleUserStatus(userId: string, active: boolean): Observable<any> {
    return this.http.put<any>(`${this.usersApi}/${userId}/status`, { active }, {
      headers: this.getAuthHeaders()
    });
  }
  
  deleteUser(userId: string): Observable<any> {
    return this.http.delete<any>(`${this.usersApi}/${userId}`, {
      headers: this.getAuthHeaders()
    });
  }

  // ========== AUTH CHECK ==========
  
  isAuthenticated(): boolean {
    if (!this.isBrowser) {
      return false;
    }
    
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('currentUser');
    
    console.log('🔐 isAuthenticated check:');
    console.log('- Token:', token ? 'EXISTS' : 'MISSING');
    console.log('- User:', user ? 'EXISTS' : 'MISSING');
    
    const isAuth = !!(token && token !== 'null' && token !== 'undefined' && 
                     user && user !== 'null' && user !== 'undefined');
    
    console.log('- Result:', isAuth ? 'AUTHENTICATED' : 'NOT AUTHENTICATED');
    return isAuth;
  }

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    const isAdmin = user?.role === 'admin';
    console.log('👑 isAdmin check:', isAdmin, 'Role:', user?.role);
    return isAdmin;
  }

  // ========== HELPERS ==========
  
  getAuthHeaders(): HttpHeaders {
    if (!this.isBrowser) {
      return new HttpHeaders({ 'Content-Type': 'application/json' });
    }
    
    const token = localStorage.getItem('token');
    
    if (!token || token === 'null' || token === 'undefined') {
      return new HttpHeaders({ 'Content-Type': 'application/json' });
    }
    
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  logout(): void {
    console.log('🔓 Logging out...');
    if (this.isBrowser) {
      localStorage.clear();
    }
    this.router.navigate(['/login']);
  }

  getCurrentUser(): any {
    if (!this.isBrowser) {
      return null;
    }
    
    try {
      const userStr = localStorage.getItem('currentUser');
      const user = userStr ? JSON.parse(userStr) : null;
      if (user) {
        console.log('👤 Current user:', user.name, 'Role:', user.role);
      }
      return user;
    } catch (e) {
      console.error('Error parsing user:', e);
      return null;
    }
  }

  getToken(): string | null {
    if (!this.isBrowser) {
      return null;
    }
    
    const token = localStorage.getItem('token');
    return token && token !== 'null' && token !== 'undefined' ? token : null;
  }
}