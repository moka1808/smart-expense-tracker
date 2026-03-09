// routes/categories.routes.js
const express = require('express');
const router = express.Router();
const Category = require('../models/category.model');
const User = require('../models/users.model'); // ADD THIS
const auth = require('../middleware/auth'); // ADD THIS

// ================= PUBLIC ROUTES =================

// GET all ACTIVE categories (for user dropdown) - NO AUTH REQUIRED
router.get('/active', async (req, res) => {
  try {
    console.log('📊 GET active categories');
    const categories = await Category.find({ active: true }).sort({ name: 1 });
    console.log(`✅ Found ${categories.length} active categories`);
    res.json(categories);
  } catch (err) {
    console.error('❌ Error fetching active categories:', err);
    res.status(500).json({ 
      message: 'Server error', 
      error: err.message 
    });
  }
});

// ================= ADMIN ROUTES (PROTECTED) =================

// GET ALL categories (admin view - shows all including inactive)
router.get('/admin', auth, async (req, res) => {
  try {
    console.log('📊 GET all categories (admin) - User ID:', req.userId);
    
    // Check if user is admin
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (user.role !== 'admin') {
      console.log('❌ User is not admin. Role:', user.role);
      return res.status(403).json({ 
        message: 'Admin access required',
        userRole: user.role 
      });
    }
    
    const categories = await Category.find().sort({ createdAt: -1 });
    console.log(`✅ Found ${categories.length} categories for admin`);
    
    res.json(categories);
    
  } catch (err) {
    console.error('❌ Error fetching admin categories:', err);
    res.status(500).json({ 
      message: 'Server error', 
      error: err.message 
    });
  }
});

// ADD new category (admin only)
router.post('/', auth, async (req, res) => {
  try {
    console.log('📝 ADD category request - User ID:', req.userId);
    
    // Check if user is admin
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (user.role !== 'admin') {
      console.log('❌ User is not admin. Role:', user.role);
      return res.status(403).json({ 
        message: 'Admin access required',
        userRole: user.role 
      });
    }
    
    const { name } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ message: 'Category name is required' });
    }
    
    // Check if category already exists
    const existingCategory = await Category.findOne({ 
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } 
    });
    
    if (existingCategory) {
      return res.status(400).json({ 
        message: 'Category already exists',
        existingCategory: existingCategory.name 
      });
    }
    
    const newCategory = new Category({
      name: name.trim(),
      active: true
    });
    
    await newCategory.save();
    
    console.log('✅ Category added:', newCategory.name);
    
    res.status(201).json(newCategory);
    
  } catch (err) {
    console.error('❌ Error adding category:', err);
    res.status(500).json({ 
      message: 'Server error', 
      error: err.message 
    });
  }
});

// UPDATE category (toggle active/inactive)
router.put('/:id', auth, async (req, res) => {
  try {
    console.log('🔄 UPDATE category - User ID:', req.userId);
    
    // Check if user is admin
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (user.role !== 'admin') {
      console.log('❌ User is not admin. Role:', user.role);
      return res.status(403).json({ 
        message: 'Admin access required',
        userRole: user.role 
      });
    }
    
    const { id } = req.params;
    const { active } = req.body;
    
    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      { active: active !== undefined ? active : true },
      { new: true }
    );
    
    if (!updatedCategory) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    console.log('✅ Category updated:', updatedCategory.name, 'Active:', updatedCategory.active);
    
    res.json(updatedCategory);
    
  } catch (err) {
    console.error('❌ Error updating category:', err);
    res.status(500).json({ 
      message: 'Server error', 
      error: err.message 
    });
  }
});

// DELETE category
router.delete('/:id', auth, async (req, res) => {
  try {
    console.log('🗑️ DELETE category - User ID:', req.userId);
    
    // Check if user is admin
    const user = await User.findById(req.userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (user.role !== 'admin') {
      console.log('❌ User is not admin. Role:', user.role);
      return res.status(403).json({ 
        message: 'Admin access required',
        userRole: user.role 
      });
    }
    
    const { id } = req.params;
    
    const deletedCategory = await Category.findByIdAndDelete(id);
    
    if (!deletedCategory) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    console.log('✅ Category deleted:', deletedCategory.name);
    
    res.json({ 
      success: true,
      message: 'Category deleted successfully',
      category: deletedCategory 
    });
    
  } catch (err) {
    console.error('❌ Error deleting category:', err);
    res.status(500).json({ 
      message: 'Server error', 
      error: err.message 
    });
  }
});

module.exports = router;