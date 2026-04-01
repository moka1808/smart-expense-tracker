const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../routes/auth.routes');

module.exports = function(req, res, next) {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        message: 'Authentication required. No token provided.' 
      });
    }
    
    const token = authHeader.replace('Bearer ', '');
    
    // Verify token
    const decoded = jwt.verify(
      token, 
      'your-super-secret-key-change-this-in-production'
    );
    
    // Add user ID to request
    req.userId = decoded.userId;
    
    next();
  } catch (error) {
    console.error('❌ Auth error:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        message: 'Invalid token. Please login again.' 
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        message: 'Token expired. Please login again.' 
      });
    }
    
    return res.status(401).json({ 
      message: 'Authentication failed.' 
    });
  }
};