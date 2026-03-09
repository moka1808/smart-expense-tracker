import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  loginData = { email: '', password: '' };
  otp = '';
  showOtpForm = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  pendingEmail = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  // ========== LOGIN METHOD ==========
  onLogin() {
    if (!this.loginData.email || !this.loginData.password) {
      this.errorMessage = 'Email and password are required';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    console.log('Login attempt:', this.loginData.email);

    this.authService.login(this.loginData).subscribe({
      next: (res: any) => {
        console.log('Login response:', res);
        this.isLoading = false;

        if (res.message === 'OTP sent to email' || res.success === true) {
          this.showOtpForm = true;
          this.pendingEmail = this.loginData.email;
          this.successMessage = `Verification code sent to ${this.loginData.email}`;
        } 
        // 🔥 ADMIN LOGIN - Direct redirect (no OTP)
        else if (res.token && res.user && res.user.role === 'admin') {
          console.log('✅ Admin login detected');
          this.successMessage = `Welcome Admin ${res.user.name}!`;
          
          // Save admin data
          localStorage.setItem('token', res.token);
          localStorage.setItem('currentUser', JSON.stringify(res.user));
          
          setTimeout(() => {
            console.log('🔄 Navigating to /admin');
            this.router.navigate(['/admin'])
              .then(success => {
                console.log('Admin navigation:', success ? 'SUCCESS' : 'FAILED');
              })
              .catch(err => {
                console.error('Navigation error:', err);
              });
          }, 1000);
        }
        // Regular user direct login (if backend allows without OTP)
        else if (res.token && res.user) {
          console.log('✅ User login (no OTP required)');
          this.successMessage = `Welcome ${res.user.name}!`;
          
          localStorage.setItem('token', res.token);
          localStorage.setItem('currentUser', JSON.stringify(res.user));
          
          setTimeout(() => {
            this.router.navigate(['/user']);
          }, 1000);
        }
      },
      error: (err: any) => {
        console.error('Login error:', err);
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Login failed';
      }
    });
  }

  // ========== OTP VERIFICATION ==========
  onVerifyOtp() {
    if (!this.otp || this.otp.length !== 6) {
      this.errorMessage = 'Please enter 6-digit OTP';
      return;
    }

    const email = this.pendingEmail || this.loginData.email;
    
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    console.log('Verifying OTP for:', email);

    this.authService.verifyOtp({ email, otp: this.otp }).subscribe({
      next: (res: any) => {
        console.log('OTP verification response:', res);
        this.isLoading = false;
        
        if (res.success && res.token && res.user) {
          this.successMessage = 'Login successful! Redirecting...';
          
          // 🔥 FIX: Check user role and redirect accordingly
          console.log('✅ OTP verified. User role:', res.user.role);
          
          // Save data
          localStorage.setItem('token', res.token);
          localStorage.setItem('currentUser', JSON.stringify(res.user));
          
          // Redirect based on role
          setTimeout(() => {
            if (res.user.role === 'admin') {
              console.log('🔄 Redirecting ADMIN to /admin');
              this.router.navigate(['/admin'])
                .then(success => {
                  console.log('Admin redirect:', success ? 'SUCCESS' : 'FAILED');
                  if (!success) {
                    // Fallback to user if admin route doesn't exist
                    this.router.navigate(['/user']);
                  }
                });
            } else {
              console.log('🔄 Redirecting USER to /user');
              this.router.navigate(['/user']);
            }
          }, 500);
        }
      },
      error: (err: any) => {
        console.error('OTP error:', err);
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Invalid OTP';
      }
    });
  }

  // ========== RESEND OTP ==========
  onResendOtp() {
    const email = this.pendingEmail || this.loginData.email;
    
    if (!email) {
      this.errorMessage = 'Email not found. Please login again.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Call login again to resend OTP
    this.authService.login({ email, password: this.loginData.password }).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.message === 'OTP sent to email') {
          this.successMessage = `New verification code sent to ${email}`;
        }
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Failed to resend OTP';
      }
    });
  }

  // ========== FORM RESET ==========
  resetForm() {
    this.loginData = { email: '', password: '' };
    this.otp = '';
    this.showOtpForm = false;
    this.errorMessage = '';
    this.successMessage = '';
    this.pendingEmail = '';
  }

  // ========== CHANGE EMAIL ==========
  changeEmail() {
    this.showOtpForm = false;
    this.otp = '';
    this.errorMessage = '';
    this.successMessage = '';
  }
}