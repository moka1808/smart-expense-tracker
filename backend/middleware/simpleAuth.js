// middleware/simpleAuth.js - FIXED VERSION with minimal logs
const jwt = require('jsonwebtoken');

// IMPORTANT: Make sure this matches your auth.routes.js secret
const JWT_SECRET = 'your-super-secret-key-change-this-in-production';

module.exports = function(req, res, next) {
  try {
    // Skip auth for OPTIONS requests and public routes
    if (req.method === 'OPTIONS' || 
        req.path.includes('/auth/') || 
        req.path === '/api/test') {
      return next();
    }

    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        message: 'Session expired. Please login again.',
        path: req.path
      });
    }
    
    const token = authHeader.replace('Bearer ', '');
    
    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Add user info to request
    req.userId = decoded.userId;
    req.userRole = decoded.role || 'user';
    
    next();
    
  } catch (error) {
    console.error('❌ Auth error:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        message: 'Session expired. Please login again.',
        error: 'Token expired'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        message: 'Invalid session. Please login again.',
        error: 'Invalid token'
      });
    }
    
    return res.status(500).json({ 
      message: 'Authentication error',
      error: error.message 
    });
  }
};