import { Injectable } from '@angular/core';
import { ExpenseService } from '../expense/expense.service';
import { Observable, map } from 'rxjs';
import { Insight, FinancialHealth, SmartTip, SpendingPattern } from '../models/insight.model';
import { userStorageKey } from './user-storage';

@Injectable({
  providedIn: 'root'
})
export class AiInsightsService {
  
  constructor(private expenseService: ExpenseService) {}

  // Main method to generate all insights
  generateAllInsights(): Observable<any> {
    return this.expenseService.getExpenses().pipe(
      map(expenses => {
        const insights = {
          unusualSpending: this.detectUnusualSpending(expenses),
          savingOpportunities: this.findSavingOpportunities(expenses),
          trend: this.analyzeTrend(expenses),
          prediction: this.predictMonthEnd(expenses),
          patterns: this.analyzePatterns(expenses),
          health: this.calculateHealthScore(expenses),
          tips: this.generateSmartTips(expenses),
          anomalies: this.detectAnomalies(expenses)
        };
        return insights;
      })
    );
  }

  // 1. Detect unusual spending patterns
  private detectUnusualSpending(expenses: any[]): Insight[] {
    const insights: Insight[] = [];
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const lastMonth = currentMonth - 1;

    // Group expenses by category for current and last month
    const currentMonthExpenses = this.groupByCategory(
      expenses.filter(e => new Date(e.date).getMonth() === currentMonth)
    );
    
    const lastMonthExpenses = this.groupByCategory(
      expenses.filter(e => new Date(e.date).getMonth() === lastMonth)
    );

    // Compare each category
    Object.keys(currentMonthExpenses).forEach(category => {
      const current = currentMonthExpenses[category] || 0;
      const last = lastMonthExpenses[category] || 0;
      
      if (last > 0) {
        const change = ((current - last) / last) * 100;
        
        if (change > 50) {
          insights.push({
            type: 'warning',
            icon: 'fa-exclamation-triangle',
            title: '🚨 Unusual Spending Alert!',
            message: `You spent ${Math.round(change)}% more on ${category} this month`,
            category: category,
            percentage: Math.round(change),
            action: 'Review expenses'
          });
        } else if (change < -30) {
          insights.push({
            type: 'success',
            icon: 'fa-smile',
            title: '🎉 Great Job!',
            message: `You reduced ${category} spending by ${Math.round(Math.abs(change))}%`,
            category: category,
            percentage: Math.round(Math.abs(change)),
            action: 'Keep it up!'
          });
        }
      }
    });

    return insights;
  }

  // 2. Find saving opportunities
  private findSavingOpportunities(expenses: any[]): Insight[] {
    const insights: Insight[] = [];
    const categoryTotals: { [key: string]: number } = {};
    
    expenses.forEach(e => {
      const cat = e.categoryName || 'Uncategorized';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + e.amount;
    });

    // Calculate average spending per category
    const totalSpent = Object.values(categoryTotals).reduce((a, b) => a + b, 0);
    
    Object.entries(categoryTotals).forEach(([category, amount]) => {
      const percentage = (amount / totalSpent) * 100;
      
      // If a category is more than 30% of total spending
      if (percentage > 30) {
        const potentialSaving = Math.round(amount * 0.15); // 15% potential saving
        
        insights.push({
          type: 'info',
          icon: 'fa-piggy-bank',
          title: '💰 Saving Opportunity',
          message: `Reduce ${category} by 15% to save ₹${potentialSaving} monthly`,
          category: category,
          value: potentialSaving,
          action: 'Create budget'
        });
      }
    });

    // Subscription detection
    const subscriptions = this.detectSubscriptions(expenses);
    if (subscriptions.length > 0) {
      const totalSubscriptionCost = subscriptions.reduce((sum, sub) => sum + sub.amount, 0);
      insights.push({
        type: 'info',
        icon: 'fa-repeat',
        title: '📱 Subscriptions Found',
        message: `You have ${subscriptions.length} subscriptions (₹${totalSubscriptionCost}/month)`,
        value: totalSubscriptionCost,
        action: 'Review subscriptions'
      });
    }

    return insights;
  }

  // Helper to detect subscriptions
  private detectSubscriptions(expenses: any[]): any[] {
    const subscriptionKeywords = ['netflix', 'spotify', 'amazon', 'prime', 'subscription', 'monthly'];
    return expenses.filter(e => 
      subscriptionKeywords.some(keyword => 
        e.title?.toLowerCase().includes(keyword) ||
        e.categoryName?.toLowerCase().includes(keyword)
      )
    );
  }

  // 3. Analyze spending trends - FIXED: Added | null to return type
  private analyzeTrend(expenses: any[]): Insight | null {
    const monthlyTotals: { [key: string]: number } = {};
    
    expenses.forEach(e => {
      const month = new Date(e.date).toLocaleString('default', { month: 'short' });
      monthlyTotals[month] = (monthlyTotals[month] || 0) + e.amount;
    });

    const months = Object.keys(monthlyTotals);
    if (months.length >= 2) {
      const lastTwoMonths = months.slice(-2);
      const current = monthlyTotals[lastTwoMonths[1]];
      const previous = monthlyTotals[lastTwoMonths[0]];
      
      const change = ((current - previous) / previous) * 100;
      const direction = change > 0 ? 'increasing' : 'decreasing';
      
      return {
        type: 'info',
        icon: 'fa-chart-line',
        title: '📊 Spending Trend',
        message: `Your spending is ${direction} by ${Math.abs(Math.round(change))}% compared to last month`,
        percentage: Math.abs(Math.round(change)),
        action: direction === 'increasing' ? 'Review expenses' : 'Great job!'
      };
    }
    
    return null; // Now allowed because return type is Insight | null
  }

  // 4. Predict month-end balance - FIXED: Added | null to return type
  private predictMonthEnd(expenses: any[]): Insight | null {
    if (expenses.length === 0) {
      return null; // No data to predict
    }

    const currentDate = new Date();
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const currentDay = currentDate.getDate();
    const daysLeft = daysInMonth - currentDay;
    
    // Calculate daily average
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const dailyAverage = totalSpent / currentDay;
    
    // Project remaining spending
    const projectedSpending = dailyAverage * daysLeft;
    
    // Get monthly income
    const monthlyIncome = Number(localStorage.getItem(userStorageKey('income'))) || 0;
    const spentSoFar = totalSpent;
    const projectedSavings = monthlyIncome - (spentSoFar + projectedSpending);
    
    let message = '';
    let type: 'success' | 'warning' | 'prediction' = 'prediction';
    
    if (projectedSavings > 0) {
      message = `You'll have ₹${Math.round(projectedSavings)} left by month end`;
      type = 'success';
    } else {
      message = `⚠️ You might overshoot by ₹${Math.abs(Math.round(projectedSavings))}`;
      type = 'warning';
    }
    
    return {
      type: type as any,
      icon: 'fa-crystal-ball',
      title: '🔮 Month End Prediction',
      message: message,
      value: Math.round(projectedSavings),
      action: projectedSavings > 0 ? 'Invest savings' : 'Reduce spending'
    };
  }

  // 5. Analyze spending patterns by day/week
  private analyzePatterns(expenses: any[]): any {
    const dayPattern: { [key: string]: number } = {
      'Monday': 0, 'Tuesday': 0, 'Wednesday': 0, 'Thursday': 0,
      'Friday': 0, 'Saturday': 0, 'Sunday': 0
    };
    
    expenses.forEach(e => {
      const day = new Date(e.date).toLocaleString('en-us', { weekday: 'long' });
      dayPattern[day] = (dayPattern[day] || 0) + e.amount;
    });
    
    // Find highest spending day
    let maxDay = '';
    let maxAmount = 0;
    Object.entries(dayPattern).forEach(([day, amount]) => {
      if (amount > maxAmount) {
        maxAmount = amount;
        maxDay = day;
      }
    });
    
    return {
      highestSpendingDay: maxDay,
      amount: Math.round(maxAmount),
      pattern: dayPattern
    };
  }

  // 6. Calculate financial health score
  private calculateHealthScore(expenses: any[]): FinancialHealth {
    const monthlyIncome = Number(localStorage.getItem(userStorageKey('income'))) || 0;
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    
    // Calculate various metrics
    const savingsRate = ((monthlyIncome - totalSpent) / monthlyIncome) * 100;
    
    // Budget adherence (assuming 50/30/20 rule)
    const needs = expenses.filter(e => ['rent', 'groceries', 'utilities'].includes(e.categoryName?.toLowerCase()))
      .reduce((sum, e) => sum + e.amount, 0);
    const needsTarget = monthlyIncome * 0.5;
    const budgetAdherence = Math.min(100, (needsTarget / (needs || 1)) * 100);
    
    // Calculate score (0-100)
    let score = 0;
    score += Math.min(40, savingsRate * 2); // Savings rate contributes up to 40
    score += Math.min(30, budgetAdherence * 0.3); // Budget adherence up to 30
    
    // Expense stability (less variation = higher score)
    const dailyExpenses = this.groupByDay(expenses);
    const avgExpense = dailyExpenses.reduce((a, b) => a + b, 0) / dailyExpenses.length || 0;
    const variance = dailyExpenses.reduce((a, b) => a + Math.pow(b - avgExpense, 2), 0) / dailyExpenses.length;
    const stabilityScore = Math.max(0, 30 - Math.min(30, variance / 1000));
    score += stabilityScore;
    
    // Round and cap at 100
    score = Math.min(100, Math.round(score));
    
    // Determine grade
    let grade: 'A' | 'B' | 'C' | 'D' | 'F';
    let message = '';
    
    if (score >= 90) {
      grade = 'A';
      message = 'Excellent! You\'re a financial superstar! 🌟';
    } else if (score >= 75) {
      grade = 'B';
      message = 'Good job! You\'re on the right track! 📈';
    } else if (score >= 60) {
      grade = 'C';
      message = 'Fair. Some room for improvement 💪';
    } else if (score >= 40) {
      grade = 'D';
      message = 'Needs attention. Let\'s work on your finances! 🔧';
    } else {
      grade = 'F';
      message = 'Time for a financial reset! 🆘';
    }
    
    return {
      score,
      grade,
      message,
      metrics: {
        savingsRate: Math.round(savingsRate),
        budgetAdherence: Math.round(budgetAdherence),
        expenseStability: Math.round(stabilityScore),
        incomeGrowth: 0 // You can add income growth calculation
      }
    };
  }

  // 7. Generate smart tips
  private generateSmartTips(expenses: any[]): SmartTip[] {
    const tips: SmartTip[] = [];
    const monthlyIncome = Number(localStorage.getItem(userStorageKey('income'))) || 0;
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const savingsRate = ((monthlyIncome - totalSpent) / monthlyIncome) * 100;
    
    // Base tips
    tips.push({
      id: '1',
      icon: 'fa-shield-alt',
      tip: 'Build an emergency fund of 3-6 months of expenses',
      priority: 'high'
    });
    
    tips.push({
      id: '2',
      icon: 'fa-credit-card',
      tip: 'Pay credit cards in full to avoid interest charges',
      priority: 'high'
    });
    
    tips.push({
      id: '3',
      icon: 'fa-chart-pie',
      tip: 'Follow the 50/30/20 rule: 50% needs, 30% wants, 20% savings',
      priority: 'medium'
    });
    
    // Personalized tips based on spending
    const foodSpending = expenses.filter(e => 
      e.categoryName?.toLowerCase().includes('food')
    ).reduce((sum, e) => sum + e.amount, 0);
    
    if (foodSpending > 5000) {
      tips.push({
        id: '4',
        icon: 'fa-utensils',
        tip: 'Try meal prepping to save ₹2000+ on food monthly',
        potentialSavings: 2000,
        category: 'Food',
        priority: 'medium'
      });
    }
    
    const entertainmentSpending = expenses.filter(e => 
      e.categoryName?.toLowerCase().includes('entertainment')
    ).reduce((sum, e) => sum + e.amount, 0);
    
    if (entertainmentSpending > 3000) {
      tips.push({
        id: '5',
        icon: 'fa-film',
        tip: 'Look for free entertainment options in your area',
        potentialSavings: 1000,
        category: 'Entertainment',
        priority: 'low'
      });
    }
    
    if (savingsRate < 10) {
      tips.push({
        id: '6',
        icon: 'fa-piggy-bank',
        tip: 'Try to save at least 10% of your income',
        priority: 'high'
      });
    }
    
    const subscriptions = this.detectSubscriptions(expenses);
    if (subscriptions.length > 3) {
      tips.push({
        id: '7',
        icon: 'fa-repeat',
        tip: `You have ${subscriptions.length} subscriptions. Review and cancel unused ones`,
        potentialSavings: 500 * subscriptions.length,
        priority: 'medium'
      });
    }
    
    return tips;
  }

  // 8. Detect anomalies (very high transactions)
  private detectAnomalies(expenses: any[]): Insight[] {
    const anomalies: Insight[] = [];
    
    // Calculate average transaction amount
    const amounts = expenses.map(e => e.amount);
    const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const stdDev = Math.sqrt(
      amounts.map(x => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) / amounts.length
    );
    
    // Find transactions > 3 standard deviations from mean
    const threshold = avg + (3 * stdDev);
    const largeTransactions = expenses.filter(e => e.amount > threshold);
    
    largeTransactions.forEach(t => {
      anomalies.push({
        type: 'warning',
        icon: 'fa-bolt',
        title: '⚡ Large Transaction Detected',
        message: `₹${t.amount} spent on ${t.title || 'Unknown'}`,
        value: t.amount,
        category: t.categoryName,
        action: 'Review transaction'
      });
    });
    
    return anomalies;
  }

  // Helper methods
  private groupByCategory(expenses: any[]): { [key: string]: number } {
    const grouped: { [key: string]: number } = {};
    expenses.forEach(e => {
      const cat = e.categoryName || 'Uncategorized';
      grouped[cat] = (grouped[cat] || 0) + e.amount;
    });
    return grouped;
  }

  private groupByDay(expenses: any[]): number[] {
    const daily: { [key: string]: number } = {};
    expenses.forEach(e => {
      const day = new Date(e.date).toDateString();
      daily[day] = (daily[day] || 0) + e.amount;
    });
    return Object.values(daily);
  }
}