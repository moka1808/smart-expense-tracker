const express = require('express');
const router = express.Router();
const Budget = require('../models/budget.model');

// Get all budgets for current user (optionally filtered by month & year)
router.get('/', async (req, res) => {
  try {
    const query = { userId: req.userId };
    if (req.query.month) query.month = Number(req.query.month);
    if (req.query.year) query.year = Number(req.query.year);

    const budgets = await Budget.find(query).sort({ year: -1, month: -1, category: 1 });
    res.json(budgets);
  } catch (err) {
    console.error('Error fetching budgets:', err);
    res.status(500).json({ message: 'Failed to load budgets', error: err.message });
  }
});

// Create or upsert budget for user + category + month + year
router.post('/', async (req, res) => {
  try {
    const { category, amount, month, year, alertThreshold } = req.body;
    if (!category || amount === undefined || !month || !year) {
      return res.status(400).json({ message: 'Category, amount, month, and year are required' });
    }

    const budget = await Budget.findOneAndUpdate(
      {
        userId: req.userId,
        category: String(category).trim(),
        month: Number(month),
        year: Number(year)
      },
      {
        amount: Number(amount),
        alertThreshold: alertThreshold !== undefined ? Number(alertThreshold) : 80
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(201).json(budget);
  } catch (err) {
    console.error('Error saving budget:', err);
    res.status(500).json({ message: 'Failed to save budget', error: err.message });
  }
});

// Update budget by ID
router.put('/:id', async (req, res) => {
  try {
    const { category, amount, month, year, alertThreshold } = req.body;
    const updated = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      {
        ...(category !== undefined && { category: String(category).trim() }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(month !== undefined && { month: Number(month) }),
        ...(year !== undefined && { year: Number(year) }),
        ...(alertThreshold !== undefined && { alertThreshold: Number(alertThreshold) })
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Budget not found' });
    }
    res.json(updated);
  } catch (err) {
    console.error('Error updating budget:', err);
    res.status(500).json({ message: 'Failed to update budget', error: err.message });
  }
});

// Delete budget by ID
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) {
      return res.status(404).json({ message: 'Budget not found' });
    }
    res.json({ message: 'Budget deleted successfully' });
  } catch (err) {
    console.error('Error deleting budget:', err);
    res.status(500).json({ message: 'Failed to delete budget', error: err.message });
  }
});

module.exports = router;
