// src/app/app.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    console.log('🔍 AppComponent initialized');
    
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