const express = require('express');
const router = express.Router();
const Income = require('../models/income.model');
const IncomeEntry = require('../models/Income');

function requireUser(req, res) {
  if (!req.userId) {
    res.status(401).json({ message: 'Authentication required' });
    return null;
  }
  return String(req.userId);
}

// Income history entries (one list per logged-in user)
router.get('/entries', async (req, res) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const entries = await IncomeEntry.find({ userId }).sort({ date: -1, createdAt: -1 });
    res.json(entries);
  } catch (err) {
    console.error('Error fetching income entries:', err);
    res.status(500).json({ message: err.message });
  }
});

router.post('/entries', async (req, res) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const { title, amount, category, date, notes } = req.body;
    if (!title || amount === undefined || amount === null || amount === '') {
      return res.status(400).json({ message: 'Title and amount are required' });
    }

    const entry = await IncomeEntry.create({
      userId,
      title: String(title).trim(),
      amount: Number(amount),
      category: category || 'other',
      date: date || new Date().toISOString().split('T')[0],
      notes: notes || ''
    });

    res.status(201).json(entry);
  } catch (err) {
    console.error('Error creating income entry:', err);
    res.status(500).json({ message: err.message });
  }
});

router.put('/entries/:id', async (req, res) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const { title, amount, category, date, notes } = req.body;
    const updated = await IncomeEntry.findOneAndUpdate(
      { _id: req.params.id, userId },
      {
        title,
        amount: Number(amount),
        category,
        date,
        notes
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Income not found' });
    }

    res.json(updated);
  } catch (err) {
    console.error('Error updating income entry:', err);
    res.status(500).json({ message: err.message });
  }
});

router.delete('/entries', async (req, res) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    await IncomeEntry.deleteMany({ userId });
    res.json({ message: 'Income entries cleared' });
  } catch (err) {
    console.error('Error clearing income entries:', err);
    res.status(500).json({ message: err.message });
  }
});

router.delete('/entries/:id', async (req, res) => {
  try {
    const userId = requireUser(req, res);
    if (!userId) return;

    const deleted = await IncomeEntry.findOneAndDelete({
      _id: req.params.id,
      userId
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Income not found' });
    }

    res.json({ message: 'Income deleted successfully' });
  } catch (err) {
    console.error('Error deleting income entry:', err);
    res.status(500).json({ message: err.message });
  }
});

// Get monthly income for current user
router.get('/monthly/:year/:month', async (req, res) => {
  try {
    const { year, month } = req.params;
    const userId = requireUser(req, res);
    if (!userId) return;
    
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
    const userId = requireUser(req, res);
    if (!userId) return;
    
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
    const userId = requireUser(req, res);
    if (!userId) return;
    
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
    
    const userId = requireUser(req, res);
    if (!userId) return;

    const updatedIncome = await Income.findOneAndUpdate(
      { _id: id, userId },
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
    
    const userId = requireUser(req, res);
    if (!userId) return;

    const deletedIncome = await IncomeEntry.findOneAndDelete({ _id: id, userId })
      || await Income.findOneAndDelete({ _id: id, userId });
    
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