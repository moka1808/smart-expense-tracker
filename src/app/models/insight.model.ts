export interface Insight {
  type: 'warning' | 'success' | 'info' | 'prediction';
  icon: string;
  title: string;
  message: string;
  value?: number;
  percentage?: number;
  category?: string;
  action?: string;
}

export interface SpendingPattern {
  category: string;
  amount: number;
  percentage: number;
  trend: 'up' | 'down' | 'stable';
  comparison: number;
}

export interface FinancialHealth {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  message: string;
  metrics: {
    savingsRate: number;
    budgetAdherence: number;
    expenseStability: number;
    incomeGrowth: number;
  };
}

export interface SmartTip {
  id: string;
  icon: string;
  tip: string;
  potentialSavings?: number;
  category?: string;
  priority: 'high' | 'medium' | 'low';
}