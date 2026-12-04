const express = require('express');
const router = express.Router();
const MonthlyIncome = require('../models/MonthlyIncome');
const jwt = require('jsonwebtoken');

// Must match the secret used when login issues the token
const JWT_SECRET = 'your-super-secret-key-change-this-in-production';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.userId = verified.userId;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }
};

router.use(authenticateToken);

// Check if current month income exists
router.get('/check', async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    
    console.log('📅 Checking monthly income for user:', req.userId);
    console.log('Current month:', currentMonth, 'Year:', currentYear);
    
    const income = await MonthlyIncome.findOne({
      userId: req.userId,
      month: currentMonth,
      year: currentYear
    });
    
    console.log('Income found?', !!income);
    
    res.json({ 
      hasIncome: !!income,
      currentMonth: currentMonth,
      currentYear: currentYear,
      income: income
    });
  } catch (error) {
    console.error('❌ Check monthly income error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add monthly income
router.post('/', async (req, res) => {
  try {
    const { amount, month, year } = req.body;
    const now = new Date();
    
    console.log('💰 Adding monthly income for user:', req.userId);
    console.log('Amount:', amount, 'Month:', month, 'Year:', year);
    
    const monthlyIncome = await MonthlyIncome.create({
      userId: req.userId,
      amount: amount,
      month: month || now.getMonth() + 1,
      year: year || now.getFullYear()
    });
    
    console.log('✅ Monthly income added:', monthlyIncome._id);
    res.json(monthlyIncome);
  } catch (error) {
    if (error.code === 11000) {
      console.log('⚠️ Income already exists for this month');
      res.status(400).json({ error: 'Income already added for this month' });
    } else {
      console.error('❌ Add monthly income error:', error);
      res.status(500).json({ error: error.message });
    }
  }
});

// Get all monthly incomes
router.get('/all', async (req, res) => {
  try {
    const incomes = await MonthlyIncome.find({ userId: req.userId })
      .sort({ year: -1, month: -1 });
    
    console.log('📊 Found', incomes.length, 'monthly incomes for user:', req.userId);
    res.json(incomes);
  } catch (error) {
    console.error('❌ Get all monthly incomes error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;