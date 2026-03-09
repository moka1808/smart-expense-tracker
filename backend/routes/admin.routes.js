const express = require('express');
const router = express.Router();

const User = require('../models/users.model');
const Expense = require('../models/expenses.model');
const Category = require('../models/category.model');

/* ================================
   ADMIN – USER MANAGEMENT
================================ */

// 🔹 GET ALL USERS (excluding password)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (err) {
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
   ADMIN – CATEGORY MANAGEMENT
================================ */

// ✅ ADD CATEGORY
router.post('/category', async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Category name required' });
    }

    const exists = await Category.findOne({ name });
    if (exists) {
      return res.status(400).json({ message: 'Category already exists' });
    }

    const category = await Category.create({
      name,
      active: true
    });

    res.json(category);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ GET ALL CATEGORIES
router.get('/category', async (req, res) => {
  try {
    const categories = await Category.find();
    res.json(categories);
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
      (sum, e) => sum + Number(e.amount),
      0
    );

    res.json({
      totalUsers,
      totalAdmins,
      totalExpenseAmount
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
