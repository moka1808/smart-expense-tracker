const express = require('express');
const router = express.Router();
const Expense = require('../models/expenses.model'); // Make sure path is correct

// GET ALL expenses - ADD POPULATE
router.get('/', async (req, res) => {
  try {
    console.log('📊 GET Expenses Request');
    
    const expenses = await Expense.find({})
      .populate('category', 'name')  // <-- ADD THIS LINE
      .sort({ date: -1 });
    
    console.log(`✅ Found ${expenses.length} expenses`);
    res.json(expenses);
    
  } catch (err) {
    console.error('❌ Error fetching expenses:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET user expenses - ADD POPULATE
router.get('/user', async (req, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    
    const expenses = await Expense.find({ userId: req.userId })
      .populate('category', 'name')  // <-- ADD THIS LINE
      .sort({ date: -1 });
    
    res.json(expenses);
    
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST new expense - ADD POPULATE AFTER SAVE
router.post('/', async (req, res) => {
  try {
    const { title, amount, category, date } = req.body;
    const userId = req.userId || req.body.userId || 'guest';
    
    const newExpense = new Expense({
      title,
      amount: Number(amount),
      category,  // This should be the category ID
      date: date || new Date(),
      userId
    });
    
    await newExpense.save();
    
    // POPULATE before sending back
    const populatedExpense = await Expense.findById(newExpense._id)
      .populate('category', 'name');  // <-- ADD THIS LINE
    
    res.status(201).json(populatedExpense);
    
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT update expense - ADD POPULATE
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const updatedExpense = await Expense.findByIdAndUpdate(
      id, 
      updateData, 
      { new: true }
    ).populate('category', 'name');  // <-- ADD THIS LINE
    
    if (!updatedExpense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    
    res.json(updatedExpense);
    
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE expense - NO CHANGE NEEDED
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedExpense = await Expense.findByIdAndDelete(id);
    
    if (!deletedExpense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    
    res.json({ message: 'Expense deleted', expense: deletedExpense });
    
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;