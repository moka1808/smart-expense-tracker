const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Expense = require('../models/expenses.model'); // Make sure path is correct
const Category = require('../models/category.model');
const auth = require('../middleware/simpleAuth');

router.use(auth);

const fallbackCategoryNames = [
  'Food', 'Entertainment', 'Shopping', 'Travel', 'Transportation',
  'Bills', 'Healthcare', 'Education', 'Rent', 'Personal Care',
  'Pets', 'Miscellaneous'
];

async function resolveCategoryId(categoryInput) {
  if (!categoryInput) return null;
  if (mongoose.Types.ObjectId.isValid(categoryInput)) {
    return categoryInput;
  }
  let catName = String(categoryInput).trim();
  const num = parseInt(catName, 10);
  if (!isNaN(num) && num >= 1 && num <= fallbackCategoryNames.length) {
    catName = fallbackCategoryNames[num - 1];
  }
  let cat = await Category.findOne({ name: { $regex: new RegExp(`^${catName}$`, 'i') } });
  if (!cat) {
    cat = await Category.create({ name: catName || 'Miscellaneous', active: true });
  }
  return cat._id;
}

// GET ALL expenses - ADD POPULATE
router.get('/', async (req, res) => {
  try {
    console.log('📊 GET Expenses Request');
    
    const expenses = await Expense.find({ userId: String(req.userId) })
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
    
    const expenses = await Expense.find({ userId: String(req.userId) })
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
    const userId = String(req.userId);
    
    const categoryId = await resolveCategoryId(category);
    
    const newExpense = new Expense({
      title,
      amount: Number(amount),
      category: categoryId,  // This should be the category ID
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
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT update expense - ADD POPULATE
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    if (updateData.category) {
      updateData.category = await resolveCategoryId(updateData.category);
    }
    
    delete updateData.userId;

    const updatedExpense = await Expense.findOneAndUpdate(
      { _id: id, userId: String(req.userId) },
      updateData, 
      { new: true }
    ).populate('category', 'name');  // <-- ADD THIS LINE
    
    if (!updatedExpense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    
    res.json(updatedExpense);
    
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE expense - NO CHANGE NEEDED
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedExpense = await Expense.findOneAndDelete({
      _id: id,
      userId: String(req.userId)
    });
    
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