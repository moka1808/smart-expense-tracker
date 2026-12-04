import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { AdminAIService } from '../../../services/admin-ai.service';

@Component({
  selector: 'app-fraud-detection',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './fraud-detection.component.html',
  styleUrl: './fraud-detection.component.css'
})
export class FraudDetectionComponent implements OnInit {
  alerts: any[] = [];
  isLoading = false;
  errorMessage = '';

  constructor(
    private aiService: AdminAIService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.runScan();
  }

  runScan(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.aiService.detectFraud([], []).subscribe({
      next: (res) => {
        this.alerts = res?.alerts || [];
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to run fraud scan';
        this.isLoading = false;
      }
    });
  }

  markReviewed(alertItem: any): void {
    alertItem.reviewed = true;
  }

  viewExpenses(): void {
    this.router.navigate(['/admin/expenses']);
  }
}
