import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AiInsightsService } from '../services/ai-insights.service';
import { Insight, FinancialHealth, SmartTip, SpendingPattern } from '../models/insight.model';

@Component({
  selector: 'app-insights',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './insights.component.html',
  styleUrls: ['./insights.component.css']
})
export class InsightsComponent implements OnInit {
  // Insights data
  unusualSpending: Insight[] = [];
  savingOpportunities: Insight[] = [];
  trend: Insight | null = null;
  prediction: Insight | null = null;
  patterns: any = null;
  healthScore: FinancialHealth | null = null;
  tips: SmartTip[] = [];
  anomalies: Insight[] = [];
  
  // UI state
  isLoading = true;
  isRefreshing = false;

  constructor(
    private aiInsightsService: AiInsightsService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadInsights();
  }

  loadInsights() {
    this.isLoading = true;
    this.aiInsightsService.generateAllInsights().subscribe({
      next: (data) => {
        this.unusualSpending = data.unusualSpending || [];
        this.savingOpportunities = data.savingOpportunities || [];
        this.trend = data.trend;
        this.prediction = data.prediction;
        this.patterns = data.patterns;
        this.healthScore = data.health;
        this.tips = data.tips || [];
        this.anomalies = data.anomalies || [];
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading insights:', error);
        this.isLoading = false;
      }
    });
  }

  refreshInsights() {
    this.isRefreshing = true;
    this.loadInsights();
    setTimeout(() => {
      this.isRefreshing = false;
    }, 1000);
  }

  getHighPriorityInsights(): Insight[] {
    return [
      ...this.unusualSpending,
      ...this.anomalies
    ].slice(0, 3);
  }

  getHealthGradient(): string {
    if (!this.healthScore) return 'linear-gradient(135deg, #667eea, #764ba2)';
    
    const score = this.healthScore.score;
    if (score >= 80) {
      return 'linear-gradient(135deg, #27ae60, #2ecc71)';
    } else if (score >= 60) {
      return 'linear-gradient(135deg, #f39c12, #e67e22)';
    } else if (score >= 40) {
      return 'linear-gradient(135deg, #e74c3c, #c0392b)';
    } else {
      return 'linear-gradient(135deg, #95a5a6, #7f8c8d)';
    }
  }

  getPredictionConfidence(): number {
    // Calculate confidence based on data quality
    return 85; // You can make this dynamic
  }

  getPeakSpendingTime(): string {
    // Analyze time patterns from expenses
    return 'Weekend Evenings'; // You can calculate this
  }

  getRecurringCount(): number {
    return this.tips.filter(t => t.category === 'subscription').length || 2;
  }

  getRecurringTotal(): number {
    return this.tips
      .filter(t => t.potentialSavings)
      .reduce((sum, t) => sum + (t.potentialSavings || 0), 0);
  }

  takeAction(insight: Insight) {
    if (insight.action?.includes('Review')) {
      this.router.navigate(['/expense']);
    } else if (insight.action?.includes('Budget')) {
      this.router.navigate(['/budget']);
    }
  }

  viewDetails(insight: Insight) {
    console.log('Viewing details for:', insight);
    // Implement detailed view
  }

  createBudget(insight: Insight) {
    this.router.navigate(['/budget'], { 
      queryParams: { 
        category: insight.category,
        amount: insight.value 
      }
    });
  }

  reviewTransaction(anomaly: Insight) {
    this.router.navigate(['/expense'], { 
      queryParams: { highlight: anomaly.value }
    });
  }

  applyTip(tip: SmartTip) {
    if (tip.category === 'Food') {
      this.router.navigate(['/budget'], { 
        queryParams: { category: 'Food' }
      });
    } else if (tip.potentialSavings) {
      alert(`💡 Tip: ${tip.tip}\nPotential Savings: ₹${tip.potentialSavings}`);
    }
  }
}