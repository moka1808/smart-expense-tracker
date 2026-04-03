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
mongoose.connect('mongodb+srv://moneywiseUser:moksha1210@cinema.fgf8grl.mongodb.net/moneywiseDB?retryWrites=true&w=majority')
  .then(() => console.log('✅ MongoDB Atlas Connected'))
  .catch(err => console.log('❌ MongoDB Error:', err));

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/users.routes');
const expenseRoutes = require('./routes/expenses.routes');
const categoryRoutes = require('./routes/categories.routes');
const monthlyIncomeRoutes = require('./routes/monthlyIncomeRoutes');
const incomeRoutes = require('./routes/income.routes'); // New income routes
const auth = require('./middleware/simpleAuth'); 

// Debug middleware - logs all requests
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.path} - Auth: ${req.header('Authorization')?.substring(0, 30) || 'None'}`);
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', auth, userRoutes); // Protected
app.use('/api/expenses', expenseRoutes); // TEMPORARILY UNPROTECTED - remove 'auth'
app.use('/api/categories', auth, categoryRoutes);
app.use('/api/monthly-income', auth, monthlyIncomeRoutes);
app.use('/api/income', auth, incomeRoutes); // New income routes

// Test route
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'API is working', 
    timestamp: new Date(),
    auth: req.header('Authorization') ? 'Has auth header' : 'No auth header'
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
  console.log('✅ Test the API: http://localhost:5000/api/test');
});