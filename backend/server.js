const dns = require('dns');
// Fix mongodb+srv SRV lookup failures (querySrv ECONNREFUSED) on some Windows/network setups
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['1.1.1.1', '8.8.8.8']);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors({
  origin: 'http://localhost:4200',
  credentials: true
}));
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/moneywiseDB';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected:', MONGODB_URI))
  .catch(err => {
    console.log('❌ Primary MongoDB Error:', err.message);
    if (!MONGODB_URI.includes('127.0.0.1')) {
      console.log('🔄 Attempting fallback to local MongoDB...');
      mongoose.connect('mongodb://127.0.0.1:27017/moneywiseDB')
        .then(() => console.log('✅ Local MongoDB Connected'))
        .catch(localErr => console.log('❌ Local MongoDB Error:', localErr.message));
    }
  });

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/users.routes');
const expenseRoutes = require('./routes/expenses.routes');
const categoryRoutes = require('./routes/categories.routes');
const monthlyIncomeRoutes = require('./routes/monthlyIncomeRoutes');
const incomeRoutes = require('./routes/income.routes');
const budgetRoutes = require('./routes/budget.routes');
const adminRoutes = require('./routes/admin.routes');
const adminAiRoutes = require('./routes/adminAi.routes');
const auth = require('./middleware/simpleAuth'); 

// Debug middleware - COMMENTED OUT to reduce logs
// app.use((req, res, next) => {
//   if (req.method !== 'GET' || req.path.includes('error')) {
//     console.log(`📥 ${req.method} ${req.path}`);
//   }
//   next();
// });

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', auth, userRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/monthly-income', auth, monthlyIncomeRoutes);
app.use('/api/income', auth, incomeRoutes);
app.use('/api/budgets', auth, budgetRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/ai', adminAiRoutes);

// Test route
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'API is working', 
    timestamp: new Date()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    message: 'API endpoint not found',
    requestedUrl: req.originalUrl 
  });
});

// Start server
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 http://localhost:${PORT}`);
});