// src/app/auth.interceptor.ts
import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  
  constructor(private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Get token from localStorage
    let token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
    
    console.log('🌐 Interceptor - Request URL:', req.url);
    console.log('🔐 Token exists:', !!token);
    
    let authReq = req;
    
    // Add token if exists and it's not an auth endpoint
    if (token && token !== 'null' && token !== 'undefined') {
      if (!req.url.includes('/auth/')) {
        console.log('✅ Adding Bearer token to:', req.url);
        authReq = req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        });
      }
    }
    
    return next.handle(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('❌ HTTP Error:', error.status, error.message);
        
        if (error.status === 401) {
          console.log('🛑 Unauthorized - Clearing session');
          if (typeof localStorage !== 'undefined') {
            localStorage.clear();
          }
          this.router.navigate(['/login']);
        }
        
        return throwError(() => error);
      })
    );
  }
}