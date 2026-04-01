const express = require('express');
const router = express.Router();
const Category = require('../models/category.model');
const User = require('../models/users.model');
const auth = require('../middleware/auth');

// ================= PUBLIC ROUTES =================

// GET all ACTIVE categories (for user dropdown) - NO AUTH REQUIRED
router.get('/active', async (req, res) => {
  try {
    const categories = await Category.find({ active: true }).sort({ name: 1 });
    res.json(categories);
  } catch (err) {
    console.error('❌ Error fetching active categories:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ================= ADMIN ROUTES (PROTECTED) =================

// GET ALL categories (admin view - shows all including inactive)
router.get('/admin', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    
    const categories = await Category.find().sort({ createdAt: -1 });
    res.json(categories);
  } catch (err) {
    console.error('❌ Error fetching admin categories:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST - Add new category
router.post('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    
    const { name } = req.body;
    if (!name || name.trim() === '') {
      return res.status(400).json({ message: 'Category name is required' });
    }
    
    const existingCategory = await Category.findOne({ 
      name: { $regex: new RegExp('^' + name.trim() + '$', 'i') } 
    });
    
    if (existingCategory) {
      return res.status(400).json({ message: 'Category already exists' });
    }
    
    const newCategory = new Category({
      name: name.trim(),
      active: true
    });
    
    await newCategory.save();
    res.status(201).json(newCategory);
  } catch (err) {
    console.error('❌ Error adding category:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT - Full update (replace entire category)
router.put('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    
    const { id } = req.params;
    const { name, active } = req.body;
    
    // Build update object - FIXED: No TypeScript syntax
    const updateData = {};
    
    if (name !== undefined) {
      // Check if name already exists (excluding current category)
      const existingCategory = await Category.findOne({ 
        name: { $regex: new RegExp('^' + name.trim() + '$', 'i') },
        _id: { $ne: id }
      });
      if (existingCategory) {
        return res.status(400).json({ message: 'Category name already exists' });
      }
      updateData.name = name.trim();
    }
    
    if (active !== undefined) {
      updateData.active = active;
    }
    
    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!updatedCategory) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    res.json(updatedCategory);
  } catch (err) {
    console.error('❌ Error updating category:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH - Partial update (update specific fields)
router.patch('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    
    const { id } = req.params;
    const updates = req.body;
    
    // Validate name uniqueness if updating name
    if (updates.name) {
      const existingCategory = await Category.findOne({ 
        name: { $regex: new RegExp('^' + updates.name.trim() + '$', 'i') },
        _id: { $ne: id }
      });
      if (existingCategory) {
        return res.status(400).json({ message: 'Category name already exists' });
      }
      updates.name = updates.name.trim();
    }
    
    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    
    if (!updatedCategory) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    res.json(updatedCategory);
  } catch (err) {
    console.error('❌ Error patching category:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE category
router.delete('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    
    const { id } = req.params;
    const deletedCategory = await Category.findByIdAndDelete(id);
    
    if (!deletedCategory) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    res.json({ 
      success: true,
      message: 'Category deleted successfully',
      category: deletedCategory 
    });
  } catch (err) {
    console.error('❌ Error deleting category:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;