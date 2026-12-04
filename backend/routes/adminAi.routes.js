const express = require('express');
const router = express.Router();
const User = require('../models/users.model');
const Expense = require('../models/expenses.model');
const Category = require('../models/category.model');

async function loadPlatformData(body) {
  const users = Array.isArray(body?.users) && body.users.length
    ? body.users
    : await User.find({ role: 'user' }).select('-password').lean();
  const expenses = Array.isArray(body?.expenses) && body.expenses.length
    ? body.expenses
    : await Expense.find().populate('category', 'name').lean();
  const categories = Array.isArray(body?.categories) && body.categories.length
    ? body.categories
    : await Category.find().lean();
  return { users, expenses, categories };
}

function getExpenseStats(expenses) {
  const amounts = expenses.map(e => Number(e.amount) || 0).filter(a => a > 0);
  const total = amounts.reduce((s, a) => s + a, 0);
  const mean = amounts.length ? total / amounts.length : 0;
  const variance = amounts.length
    ? amounts.reduce((s, a) => s + Math.pow(a - mean, 2), 0) / amounts.length
    : 0;
  const stdDev = Math.sqrt(variance);
  return { total, mean, stdDev, count: amounts.length };
}

// 1. AI Fraud Detection
router.post('/detect-fraud', async (req, res) => {
  try {
    const { users, expenses } = await loadPlatformData(req.body);
    const { mean, stdDev } = getExpenseStats(expenses);
    const highThreshold = Math.max(mean + 2.5 * stdDev, 10000);
    const userMap = new Map(users.map(u => [String(u._id), u]));

    const alerts = [];
    const seenPairs = new Map();

    for (const exp of expenses) {
      const amount = Number(exp.amount) || 0;
      const user = userMap.get(String(exp.userId));
      const userName = user?.name || user?.email || 'User';
      const dateStr = exp.date ? new Date(exp.date).toISOString().split('T')[0] : 'Unknown';

      if (amount >= highThreshold && amount > 0) {
        alerts.push({
          id: exp._id,
          userId: exp.userId,
          userName,
          severity: amount >= highThreshold * 1.5 ? 'high' : 'medium',
          title: 'Unusually High Expense',
          description: `"${exp.title || 'Expense'}" is significantly above platform average (₹${Math.round(mean)}).`,
          amount,
          time: dateStr
        });
      }

      const dupKey = `${exp.userId}-${exp.title}-${amount}-${dateStr}`;
      if (seenPairs.has(dupKey)) {
        alerts.push({
          id: exp._id,
          userId: exp.userId,
          userName,
          severity: 'medium',
          title: 'Potential Duplicate Transaction',
          description: `Repeated charge "${exp.title}" of ₹${amount} on ${dateStr}.`,
          amount,
          time: dateStr
        });
      } else {
        seenPairs.set(dupKey, true);
      }
    }

    res.json({ alerts: alerts.slice(0, 20) });
  } catch (err) {
    res.status(500).json({ message: 'Fraud detection failed', error: err.message });
  }
});

// 2. User Behavior Analysis
router.post('/user-behavior', async (req, res) => {
  try {
    const { users, expenses } = await loadPlatformData(req.body);
    const now = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    const expensesByUser = new Map();
    for (const exp of expenses) {
      const uid = String(exp.userId);
      if (!expensesByUser.has(uid)) expensesByUser.set(uid, []);
      expensesByUser.get(uid).push(exp);
    }

    let powerUsers = 0;
    let atRiskUsers = 0;
    let inactiveUsers = 0;

    for (const user of users) {
      const uid = String(user._id);
      const userExps = expensesByUser.get(uid) || [];
      const recentExps = userExps.filter(e => e.date && (now - new Date(e.date).getTime()) <= thirtyDaysMs);

      if (userExps.length >= 10 || recentExps.length >= 5) {
        powerUsers++;
      } else if (recentExps.length === 0 && userExps.length > 0) {
        atRiskUsers++;
      } else if (userExps.length === 0 || user.active === false) {
        inactiveUsers++;
      }
    }

    res.json({
      totalUsers: users.length,
      powerUsers,
      atRiskUsers,
      inactiveUsers
    });
  } catch (err) {
    res.status(500).json({ message: 'User behavior analysis failed', error: err.message });
  }
});

// 3. Financial Forecast
router.post('/forecast', async (req, res) => {
  try {
    const { expenses } = await loadPlatformData(req.body);
    const monthlyTotals = new Map();

    for (const exp of expenses) {
      if (!exp.date) continue;
      const d = new Date(exp.date);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyTotals.set(key, (monthlyTotals.get(key) || 0) + (Number(exp.amount) || 0));
    }

    const sortedMonths = Array.from(monthlyTotals.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const values = sortedMonths.map(([, v]) => v);
    const avgMonthly = values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;

    let growthRate = 0;
    if (values.length >= 2 && values[values.length - 2] > 0) {
      growthRate = ((values[values.length - 1] - values[values.length - 2]) / values[values.length - 2]) * 100;
    }

    const clampedGrowth = Math.max(-25, Math.min(25, Math.round(growthRate)));
    const nextMonthPrediction = Math.round(avgMonthly * (1 + clampedGrowth / 100));
    const quarterlyForecast = Math.round(nextMonthPrediction * 3);
    const yearlyProjection = Math.round(nextMonthPrediction * 12);
    const confidence = Math.min(95, 55 + values.length * 6);

    const insights = [];
    if (sortedMonths.length > 0) {
      const latest = sortedMonths[sortedMonths.length - 1];
      insights.push(`Latest recorded month (${latest[0]}) totaled ₹${Math.round(latest[1]).toLocaleString()}.`);
    }
    insights.push(`Average monthly platform spending is ₹${Math.round(avgMonthly).toLocaleString()} across ${values.length || 1} month(s).`);
    insights.push(clampedGrowth >= 0
      ? `Spending trend is up ${clampedGrowth}% compared to the prior month.`
      : `Spending trend decreased by ${Math.abs(clampedGrowth)}% compared to the prior month.`);

    res.json({
      nextMonthPrediction,
      quarterlyForecast,
      yearlyProjection,
      quarterlyGrowth: clampedGrowth,
      confidence,
      insights
    });
  } catch (err) {
    res.status(500).json({ message: 'Forecast failed', error: err.message });
  }
});

// 4. Anomaly Detection
router.post('/anomalies', async (req, res) => {
  try {
    const { expenses } = await loadPlatformData(req.body);
    const { mean, stdDev } = getExpenseStats(expenses);
    const threshold = Math.max(mean + 2 * stdDev, mean * 2.5);

    const anomalies = expenses
      .filter(e => (Number(e.amount) || 0) > threshold && (Number(e.amount) || 0) > 0)
      .slice(0, 10)
      .map(e => ({
        id: e._id,
        userId: e.userId,
        type: 'Spending Spike',
        risk: (Number(e.amount) || 0) > threshold * 1.5 ? 'high' : 'medium',
        description: `${e.title || 'Transaction'} of ₹${e.amount} exceeds normal average (₹${Math.round(mean)}).`,
        detectedAt: e.date || e.createdAt || new Date()
      }));

    res.json({ anomalies });
  } catch (err) {
    res.status(500).json({ message: 'Anomaly detection failed', error: err.message });
  }
});

// 5. Smart Recommendations
router.post('/recommendations', async (req, res) => {
  try {
    const { users, expenses, categories } = await loadPlatformData(req.body);
    const recommendations = [];

    const inactiveCount = users.filter(u => u.active === false).length;
    if (inactiveCount > 0) {
      recommendations.push({
        id: 'inactive-users',
        priority: 'high',
        title: 'Re-engage Inactive Accounts',
        message: `${inactiveCount} user account(s) are currently inactive. Review or send a re-engagement reminder.`,
        impact: 'Improves user retention'
      });
    }

    const inactiveCategories = categories.filter(c => c.active === false).length;
    if (inactiveCategories > 0) {
      recommendations.push({
        id: 'inactive-categories',
        priority: 'low',
        title: 'Clean Up Unused Categories',
        message: `${inactiveCategories} category/categories are disabled. Consider archiving or reactivating them.`,
        impact: 'Simplifies expense entry'
      });
    }

    const catTotals = new Map();
    for (const e of expenses) {
      const name = e.category?.name || e.categoryName || 'Other';
      catTotals.set(name, (catTotals.get(name) || 0) + (Number(e.amount) || 0));
    }
    const topCat = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topCat) {
      recommendations.push({
        id: 'top-category',
        priority: 'medium',
        title: `Monitor Top Category: ${topCat[0]}`,
        message: `"${topCat[0]}" accounts for ₹${Math.round(topCat[1]).toLocaleString()} in total spending. Encourage users to set category budgets.`,
        impact: 'Helps users control top spending area'
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        id: 'healthy-platform',
        priority: 'low',
        title: 'Platform Metrics Look Healthy',
        message: 'User activity and category usage are balanced with no immediate bottlenecks.',
        impact: 'Maintain current engagement'
      });
    }

    res.json({ recommendations });
  } catch (err) {
    res.status(500).json({ message: 'Recommendations failed', error: err.message });
  }
});

// 6. AI Chat Assistant
router.post('/chat', async (req, res) => {
  try {
    const query = String(req.body?.query || '').trim().toLowerCase();
    const { users, expenses } = await loadPlatformData({});
    const totalAmount = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const avgPerUser = users.length ? totalAmount / users.length : 0;

    let response = '';

    if (query.includes('highest') || query.includes('top user')) {
      const byUser = new Map();
      for (const e of expenses) {
        const uid = String(e.userId);
        byUser.set(uid, (byUser.get(uid) || 0) + (Number(e.amount) || 0));
      }
      const userMap = new Map(users.map(u => [String(u._id), u]));
      const ranked = Array.from(byUser.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([uid, amt], idx) => `${idx + 1}. ${userMap.get(uid)?.name || userMap.get(uid)?.email || uid}: ₹${Math.round(amt).toLocaleString()}`);
      response = ranked.length
        ? `Top spending users: ${ranked.join(' | ')}`
        : 'No expense records found yet.';
    } else if (query.includes('not logged') || query.includes('inactive')) {
      const inactive = users.filter(u => u.active === false);
      response = inactive.length
        ? `${inactive.length} user(s) are inactive: ${inactive.slice(0, 5).map(u => u.name || u.email).join(', ')}.`
        : `All ${users.length} registered users are currently active.`;
    } else if (query.includes('average')) {
      response = `Across ${users.length} users and ${expenses.length} expenses (total ₹${Math.round(totalAmount).toLocaleString()}), the average expense per user is ₹${Math.round(avgPerUser).toLocaleString()}.`;
    } else if (query.includes('engagement')) {
      response = `You have ${users.length} users and ${expenses.length} recorded transactions. Encouraging users to set monthly budgets and categorize expenses helps boost retention.`;
    } else {
      response = `Platform summary: ${users.length} users, ${expenses.length} expenses totaling ₹${Math.round(totalAmount).toLocaleString()} (avg ₹${Math.round(avgPerUser).toLocaleString()}/user).`;
    }

    res.json({ response });
  } catch (err) {
    res.status(500).json({ message: 'AI chat failed', error: err.message });
  }
});

module.exports = router;
