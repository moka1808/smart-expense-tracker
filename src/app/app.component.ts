import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `
    <router-outlet></router-outlet>
  `
})
export class AppComponent implements OnInit {
  title = 'moneywise-app';
  private isBrowser: boolean;

  constructor(
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit() {
    console.log('🔍 AppComponent initialized');
    
    // Only check authentication in browser
    if (!this.isBrowser) {
      return;
    }
    
    // Check if user is authenticated
    if (this.authService.isAuthenticated()) {
      console.log('✅ User is authenticated on app start');
      const user = this.authService.getCurrentUser();
      
      // Navigate based on role
      if (user?.role === 'admin') {
        this.router.navigate(['/admin']);
      } else {
        this.router.navigate(['/user']);
      }
    } else {
      console.log('⚠️ User not authenticated, staying on login page');
    }
  }
}