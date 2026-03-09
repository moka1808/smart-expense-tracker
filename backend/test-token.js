const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-super-secret-key-change-this-in-production';

// Test token generation
const testPayload = {
  userId: '69628c8d56a0e7e3c8bec0f5',
  email: 'test@example.com',
  role: 'user'
};

try {
  const token = jwt.sign(testPayload, JWT_SECRET, { expiresIn: '7d' });
  console.log('=== TEST TOKEN GENERATION ===');
  console.log('Token:', token);
  console.log('Token length:', token.length);
  console.log('Add to localStorage in Angular:');
console.log('localStorage.setItem("token", "' + token + '");');

  // Verify it
  const decoded = jwt.verify(token, JWT_SECRET);
  console.log('Decoded:', decoded);
  console.log('✅ Token generation working!');
} catch (error) {
  console.error('❌ Token error:', error.message);
}