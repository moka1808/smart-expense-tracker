const express = require('express');
const router = express.Router();
const Budget = require('../models/budget.model');
const Expense = require('../models/expenses.model');
const auth = require('../middleware/auth');

// ==================== GET ALL BUDGETS ====================
router.get('/', auth, async (req, res) => {
  try {
    const budgets = await Budget.find({ userId: req.userId });
    res.json(budgets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== CREATE NEW BUDGET ====================
router.post('/', auth, async (req, res) => {
  try {
    const { categoryId, categoryName, amount } = req.body;
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const existingBudget = await Budget.findOne({
      userId: req.userId,
      categoryId: categoryId,
      month: currentMonth,
      year: currentYear
    });
    
    if (existingBudget) {
      return res.status(400).json({ message: 'Budget already exists for this category this month' });
    }
    
    const budget = new Budget({
      userId: req.userId,
      categoryId,
      categoryName,
      amount,
      month: currentMonth,
      year: currentYear
    });
    
    await budget.save();
    res.status(201).json(budget);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== DELETE BUDGET ====================
router.delete('/:id', auth, async (req, res) => {
  try {
    await Budget.findByIdAndDelete(req.params.id);
    res.json({ message: 'Budget deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== CHECK BUDGET STATUS WITH ALERTS ====================
router.get('/status', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    console.log('📊 Checking budget status for user:', userId);
    console.log('Current Month:', currentMonth + 1, 'Year:', currentYear);
    
    // Get all budgets for user
    const budgets = await Budget.find({ 
      userId: userId,
      month: currentMonth,
      year: currentYear
    });
    
    console.log('📋 Budgets found:', budgets.length);
    budgets.forEach(b => {
      console.log(`  - ${b.categoryName}: ₹${b.amount}`);
    });
    
    // Get current month expenses
    const startDate = new Date(currentYear, currentMonth, 1);
    const endDate = new Date(currentYear, currentMonth + 1, 0);
    
    const expenses = await Expense.find({ 
      userId: userId,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    }).populate('category', 'name');
    
    console.log('💰 Expenses found this month:', expenses.length);
    
    // Calculate spending by category ID
    const categorySpending = {};
    
    expenses.forEach(exp => {
      let categoryId = null;
      let categoryName = 'Uncategorized';
      
      if (exp.category) {
        if (typeof exp.category === 'object') {
          categoryId = exp.category._id.toString();
          categoryName = exp.category.name;
        } else if (typeof exp.category === 'string') {
          categoryId = exp.category;
        }
      }
      
      if (categoryId) {
        categorySpending[categoryId] = (categorySpending[categoryId] || 0) + exp.amount;
        console.log(`  - ${categoryName}: ₹${exp.amount} (Total: ₹${categorySpending[categoryId]})`);
      }
    });
    
    // Generate alerts
    const alerts = [];
    
    for (const budget of budgets) {
      const spent = categorySpending[budget.categoryId] || 0;
      const percentage = (spent / budget.amount) * 100;
      
      console.log(`📊 Budget check for ${budget.categoryName}: Spent ₹${spent} / Budget ₹${budget.amount} = ${percentage.toFixed(1)}%`);
      
      if (percentage >= 100) {
        alerts.push({
          type: 'danger',
          category: budget.categoryName,
          message: `⚠️ EXCEEDED! You spent ₹${spent} of ₹${budget.amount} budget for ${budget.categoryName}`,
          spent: spent,
          budget: budget.amount,
          percentage: Math.round(percentage)
        });
        console.log(`  🔴 ALERT: EXCEEDED!`);
      } else if (percentage >= 80) {
        alerts.push({
          type: 'warning',
          category: budget.categoryName,
          message: `⚠️ WARNING! You used ${Math.round(percentage)}% of your ${budget.categoryName} budget (₹${spent} of ₹${budget.amount})`,
          spent: spent,
          budget: budget.amount,
          percentage: Math.round(percentage)
        });
        console.log(`  🟡 ALERT: ${Math.round(percentage)}% used`);
      } else {
        console.log(`  ✅ Within budget: ${Math.round(percentage)}% used`);
      }
    }
    
    console.log(`📢 Total alerts generated: ${alerts.length}`);
    
    res.json({
      alerts: alerts,
      budgets: budgets,
      categorySpending: categorySpending,
      totalExpenses: expenses.length,
      month: currentMonth + 1,
      year: currentYear
    });
    
  } catch (err) {
    console.error('❌ Error checking budget status:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;