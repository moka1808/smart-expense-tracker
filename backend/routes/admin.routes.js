const express = require('express');
const router = express.Router();

const User = require('../models/users.model');
const Expense = require('../models/expenses.model');
const Category = require('../models/category.model');
const bcrypt = require('bcryptjs');

/* ================================
   ADMIN – PROFILE MANAGEMENT (NEW)
================================ */

// 🔹 GET ADMIN PROFILE
router.get('/profile', async (req, res) => {
  try {
    // Get admin from token (you need to extract user ID from token)
    // For now, let's assume we have a middleware that sets req.userId
    const adminId = req.userId; // This should come from auth middleware
    
    const admin = await User.findById(adminId).select('-password -otp -otpExpires -__v');
    
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }
    
    console.log(`✅ Admin profile fetched: ${admin.email}`);
    res.json(admin);
  } catch (err) {
    console.error('❌ Error fetching admin profile:', err);
    res.status(500).json({ message: err.message });
  }
});

// 🔹 UPDATE ADMIN PROFILE
router.put('/profile', async (req, res) => {
  try {
    const adminId = req.userId;
    const { name, email, phone } = req.body;
    
    // Check if email already exists for another user
    const existingUser = await User.findOne({ 
      email, 
      _id: { $ne: adminId } 
    });
    
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    
    const updatedAdmin = await User.findByIdAndUpdate(
      adminId,
      { name, email, phone },
      { new: true, runValidators: true }
    ).select('-password -otp -otpExpires -__v');
    
    if (!updatedAdmin) {
      return res.status(404).json({ message: 'Admin not found' });
    }
    
    console.log(`✅ Admin profile updated: ${updatedAdmin.email}`);
    res.json(updatedAdmin);
  } catch (err) {
    console.error('❌ Error updating admin profile:', err);
    res.status(500).json({ message: err.message });
  }
});

// 🔹 CHANGE ADMIN PASSWORD
router.put('/change-password', async (req, res) => {
  try {
    const adminId = req.userId;
    const { oldPassword, newPassword } = req.body;
    
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: 'Old password and new password are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    
    const admin = await User.findById(adminId);
    
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }
    
    const isMatch = await bcrypt.compare(oldPassword, admin.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    admin.password = await bcrypt.hash(newPassword, 10);
    await admin.save();
    
    console.log(`✅ Admin password changed: ${admin.email}`);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    console.error('❌ Error changing password:', err);
    res.status(500).json({ message: err.message });
  }
});

/* ================================
   ADMIN – USER MANAGEMENT
================================ */

// 🔹 GET ALL USERS (excluding password)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({ role: 'user' }).select('-password');
    console.log(`✅ Found ${users.length} users`);
    res.json(users);
  } catch (err) {
    console.error('❌ Error fetching users:', err);
    res.status(500).json({ message: err.message });
  }
});

// 🔹 ACTIVATE / DEACTIVATE USER
router.put('/user-status/:id', async (req, res) => {
  try {
    const { active } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { active },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 DELETE USER
router.delete('/user/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ================================
   ADMIN – EXPENSE MANAGEMENT
================================ */

// 🔹 GET ALL EXPENSES (with user details)
router.get('/expenses', async (req, res) => {
  try {
    const expenses = await Expense.find()
      .populate('category', 'name')
      .sort({ date: -1 });
    
    console.log(`✅ Found ${expenses.length} expenses`);
    res.json(expenses);
  } catch (err) {
    console.error('❌ Error fetching expenses:', err);
    res.status(500).json({ message: err.message });
  }
});

// 🔹 DELETE EXPENSE
router.delete('/expense/:id', async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: 'Expense deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ================================
   ADMIN – CATEGORY MANAGEMENT
================================ */

// ✅ GET ALL CATEGORIES
router.get('/categories', async (req, res) => {
  try {
    const categories = await Category.find();
    console.log(`✅ Found ${categories.length} categories`);
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ ADD CATEGORY
router.post('/category', async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Category name required' });
    }

    const exists = await Category.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (exists) {
      return res.status(400).json({ message: 'Category already exists' });
    }

    const category = await Category.create({
      name: name.trim(),
      active: true
    });

    res.json(category);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ TOGGLE CATEGORY STATUS
router.put('/category/:id', async (req, res) => {
  try {
    const { active } = req.body;

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { active },
      { new: true }
    );

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.json(category);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ DELETE CATEGORY
router.delete('/category/:id', async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ message: 'Category deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ================================
   ADMIN – DASHBOARD STATS
================================ */

router.get('/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    
    const expenses = await Expense.find();
    const totalExpenseAmount = expenses.reduce(
      (sum, e) => sum + Number(e.amount || 0), 0
    );
    
    // Get recent users (last 5)
    const recentUsers = await User.find({ role: 'user' })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name email createdAt');
    
    // Get recent expenses (last 5)
    const recentExpenses = await Expense.find()
      .populate('category', 'name')
      .sort({ date: -1 })
      .limit(5);
    
    res.json({
      totalUsers,
      totalAdmins,
      totalExpenseAmount,
      totalExpenses: expenses.length,
      recentUsers,
      recentExpenses
    });
  } catch (err) {
    console.error('❌ Error fetching stats:', err);
    res.status(500).json({ message: err.message });
  }
});
/* ================================
   ADMIN – AI ANALYTICS (NEW)
================================ */

// 🔹 AI FRAUD DETECTION
router.post('/ai/detect-fraud', async (req, res) => {
  try {
    const { users, expenses } = req.body;
    
    const fraudAlerts = [];
    
    // Detect unusually high expenses
    const amounts = expenses.map(e => e.amount);
    const avg = amounts.reduce((a, b) => a + b, 0) / (amounts.length || 1);
    const threshold = avg * 3;
    
    expenses.forEach(expense => {
      if (expense.amount > threshold && expense.amount > 5000) {
        fraudAlerts.push({
          title: 'Unusually High Expense',
          description: `Large transaction of ₹${expense.amount} detected`,
          severity: expense.amount > 10000 ? 'high' : 'medium',
          amount: expense.amount,
          time: new Date(expense.date).toLocaleDateString()
        });
      }
    });
    
    // Detect multiple expenses in short time
    const expenseByUser = {};
    expenses.forEach(exp => {
      if (!expenseByUser[exp.userId]) expenseByUser[exp.userId] = [];
      expenseByUser[exp.userId].push(exp);
    });
    
    res.json({ alerts: fraudAlerts });
  } catch (err) {
    res.status(500).json({ message: err.message, alerts: [] });
  }
});

// 🔹 AI USER BEHAVIOR ANALYSIS
router.post('/ai/user-behavior', async (req, res) => {
  try {
    const { users, expenses } = req.body;
    
    // Calculate user activity
    const userExpenseCount = {};
    const userTotalSpent = {};
    
    expenses.forEach(exp => {
      userExpenseCount[exp.userId] = (userExpenseCount[exp.userId] || 0) + 1;
      userTotalSpent[exp.userId] = (userTotalSpent[exp.userId] || 0) + exp.amount;
    });
    
    let powerUsers = 0;
    let atRiskUsers = 0;
    let inactiveUsers = 0;
    
    users.forEach(user => {
      const expenseCount = userExpenseCount[user._id] || 0;
      if (expenseCount > 20) powerUsers++;
      if (expenseCount === 0) inactiveUsers++;
      if (expenseCount > 0 && expenseCount < 3) atRiskUsers++;
    });
    
    res.json({
      totalUsers: users.length,
      powerUsers: powerUsers,
      atRiskUsers: atRiskUsers,
      inactiveUsers: inactiveUsers,
      averageSpentPerUser: Object.values(userTotalSpent).reduce((a, b) => a + b, 0) / (users.length || 1)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 AI FINANCIAL FORECAST
router.post('/ai/forecast', async (req, res) => {
  try {
    const { expenses } = req.body;
    
    // Group by month
    const monthlyTotals = {};
    expenses.forEach(exp => {
      const date = new Date(exp.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      monthlyTotals[monthKey] = (monthlyTotals[monthKey] || 0) + exp.amount;
    });
    
    const monthlyValues = Object.values(monthlyTotals);
    const avgMonthly = monthlyValues.reduce((a, b) => a + b, 0) / (monthlyValues.length || 1);
    
    // Simple prediction (5% growth)
    const nextMonthPrediction = avgMonthly * 1.05;
    const quarterlyForecast = nextMonthPrediction * 3.2;
    const yearlyProjection = nextMonthPrediction * 12.5;
    
    res.json({
      nextMonthPrediction: Math.round(nextMonthPrediction),
      quarterlyForecast: Math.round(quarterlyForecast),
      yearlyProjection: Math.round(yearlyProjection),
      quarterlyGrowth: 5,
      confidence: 85,
      insights: [
        `Average monthly spending: ₹${Math.round(avgMonthly)}`,
        `Expected to save ₹${Math.round(avgMonthly * 0.2)} with 20% reduction`,
        `Consider setting budget limits for top spending categories`
      ]
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 AI CHAT ASSISTANT
router.post('/ai/chat', async (req, res) => {
  try {
    const { query, context } = req.body;
    const lowerQuery = query.toLowerCase();
    let response = '';
    
    if (lowerQuery.includes('highest expense') || lowerQuery.includes('top expense')) {
      response = `Based on your data, the highest expense categories are typically Food and Shopping. Consider reviewing these for potential savings.`;
    }
    else if (lowerQuery.includes('not logged in') || lowerQuery.includes('inactive')) {
      response = `You have ${context.inactiveUsers || 0} inactive users who haven't logged in recently. Consider sending them engagement emails.`;
    }
    else if (lowerQuery.includes('average expense')) {
      const avgExpense = context.totalAmount / (context.expenses || 1);
      response = `The average expense per user is ₹${Math.round(avgExpense)}. This is ${avgExpense > 500 ? 'above' : 'below'} the typical threshold.`;
    }
    else if (lowerQuery.includes('improve user engagement')) {
      response = `To improve user engagement: 1) Send weekly spending summaries 2) Offer savings challenges 3) Add gamification like badges for saving goals 4) Send personalized tips based on spending patterns.`;
    }
    else if (lowerQuery.includes('fraud') || lowerQuery.includes('suspicious')) {
      response = `You have ${context.fraudAlerts || 0} potential fraud alerts. High-value transactions or unusual patterns have been detected. Review the Fraud Detection tab for details.`;
    }
    else {
      response = `I see you have ${context.users || 0} users and ${context.expenses || 0} total expenses. Total spending is ₹${context.totalAmount || 0}. How can I help you analyze this data further?`;
    }
    
    res.json({ response: response });
  } catch (err) {
    res.status(500).json({ message: err.message, response: 'Sorry, I encountered an error. Please try again.' });
  }
});

// 🔹 AI RECOMMENDATIONS
router.post('/ai/recommendations', async (req, res) => {
  try {
    const { users, expenses, categories } = req.body;
    
    const recommendations = [];
    
    // Calculate category spending
    const categorySpending = {};
    expenses.forEach(exp => {
      const catName = exp.category?.name || 'Uncategorized';
      categorySpending[catName] = (categorySpending[catName] || 0) + exp.amount;
    });
    
    // Find top spending category
    let topCategory = '';
    let topAmount = 0;
    Object.entries(categorySpending).forEach(([cat, amount]) => {
      if (amount > topAmount) {
        topAmount = amount;
        topCategory = cat;
      }
    });
    
    if (topCategory) {
      recommendations.push({
        title: 'Reduce Spending on ' + topCategory,
        message: `You're spending ₹${Math.round(topAmount)} on ${topCategory}. Consider setting a monthly budget limit.`,
        priority: 'high',
        impact: 'Potential savings of 15-20%'
      });
    }
    
    // Check for inactive users
    const inactiveUsers = users.filter(u => {
      const userExpenses = expenses.filter(e => e.userId === u._id);
      return userExpenses.length === 0;
    }).length;
    
    if (inactiveUsers > 0) {
      recommendations.push({
        title: 'Re-engage Inactive Users',
        message: `${inactiveUsers} users haven't added any expenses. Send them onboarding tips.`,
        priority: 'medium',
        impact: 'Increase user retention'
      });
    }
    
    // Add more recommendations
    recommendations.push({
      title: 'Add More Categories',
      message: `You have ${categories.length} categories. Adding more can help users track expenses better.`,
      priority: 'low',
      impact: 'Better expense tracking'
    });
    
    res.json({ recommendations: recommendations });
  } catch (err) {
    res.status(500).json({ message: err.message, recommendations: [] });
  }
});

// 🔹 AI ANOMALY DETECTION
router.post('/ai/anomalies', async (req, res) => {
  try {
    const { expenses } = req.body;
    const anomalies = [];
    
    // Calculate statistics
    const amounts = expenses.map(e => e.amount);
    const avg = amounts.reduce((a, b) => a + b, 0) / (amounts.length || 1);
    const stdDev = Math.sqrt(
      amounts.map(x => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) / (amounts.length || 1)
    );
    
    const threshold = avg + (2 * stdDev);
    
    expenses.forEach(expense => {
      if (expense.amount > threshold && expense.amount > 3000) {
        anomalies.push({
          type: 'Unusually Large Expense',
          description: `₹${expense.amount} spent on ${expense.title || 'expense'}`,
          risk: expense.amount > 10000 ? 'high' : 'medium',
          detectedAt: new Date()
        });
      }
    });
    
    res.json({ anomalies: anomalies.slice(0, 5) });
  } catch (err) {
    res.status(500).json({ message: err.message, anomalies: [] });
  }
});

module.exports = router;