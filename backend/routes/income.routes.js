const express = require('express');
const router = express.Router();
const Income = require('../models/income.model');

// Get monthly income for current user
router.get('/monthly/:year/:month', async (req, res) => {
  try {
    const { year, month } = req.params;
    const userId = req.userId || 'guest';
    
    const income = await Income.findOne({
      userId,
      year: parseInt(year),
      month: parseInt(month)
    });
    
    res.json(income || { amount: 0, source: 'Not set' });
  } catch (err) {
    console.error('Error fetching monthly income:', err);
    res.status(500).json({ message: err.message });
  }
});

// Get all monthly incomes for current user
router.get('/all', async (req, res) => {
  try {
    const userId = req.userId || 'guest';
    
    const incomes = await Income.find({ userId })
      .sort({ year: -1, month: -1 });
    
    res.json(incomes);
  } catch (err) {
    console.error('Error fetching all incomes:', err);
    res.status(500).json({ message: err.message });
  }
});

// Set monthly income
router.post('/monthly', async (req, res) => {
  try {
    const { amount, year, month, source } = req.body;
    const userId = req.userId || 'guest';
    
    const income = await Income.findOneAndUpdate(
      { userId, year, month },
      { 
        amount: Number(amount),
        source: source || 'Monthly Income'
      },
      { upsert: true, new: true }
    );
    
    res.json(income);
  } catch (err) {
    console.error('Error setting monthly income:', err);
    res.status(500).json({ message: err.message });
  }
});

// Update income
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, source } = req.body;
    
    const updatedIncome = await Income.findByIdAndUpdate(
      id,
      { amount: Number(amount), source },
      { new: true }
    );
    
    if (!updatedIncome) {
      return res.status(404).json({ message: 'Income not found' });
    }
    
    res.json(updatedIncome);
  } catch (err) {
    console.error('Error updating income:', err);
    res.status(500).json({ message: err.message });
  }
});

// Delete income
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const deletedIncome = await Income.findByIdAndDelete(id);
    
    if (!deletedIncome) {
      return res.status(404).json({ message: 'Income not found' });
    }
    
    res.json({ message: 'Income deleted successfully' });
  } catch (err) {
    console.error('Error deleting income:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;