const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  title: String,
  amount: Number,
  category: {
    type: mongoose.Schema.Types.ObjectId,  // <-- Change to ObjectId
    ref: 'Category',                        // <-- Add reference to Category model
    required: true
  },
  date: String,
  userId: String
});

module.exports = mongoose.model('Expense', expenseSchema);