// backend/test-backend.js
const jwt = require('jsonwebtoken');

console.log('=== TESTING JWT TOKEN GENERATION ===');

// Your JWT secret - must match authRoutes.js
const JWT_SECRET = 'your-super-secret-key-change-this-in-production';

console.log('1. Checking JWT_SECRET...');
console.log('JWT_SECRET exists?', !!JWT_SECRET);
console.log('JWT_SECRET:', JWT_SECRET);
console.log('JWT_SECRET length:', JWT_SECRET?.length || 0);

if (!JWT_SECRET || JWT_SECRET.length < 10) {
  console.error('❌ ERROR: JWT_SECRET is too weak or missing!');
  console.log('Please set a strong JWT_SECRET in authRoutes.js');
  process.exit(1);
}

console.log('\n2. Testing token generation...');
const testPayload = {
  userId: '69628c8d56a0e7e3c8bec0f5',
  email: 'test@example.com',
  role: 'user'
};

try {
  const token = jwt.sign(testPayload, JWT_SECRET, { expiresIn: '7d' });
  console.log('✅ SUCCESS: Token generated!');
  console.log('Token (first 50 chars):', token.substring(0, 50) + '...');
  console.log('Full token length:', token.length);
  
  const parts = token.split('.');
  console.log('Token parts:', parts.length);
  console.log('Part 1 (header):', parts[0]);
  console.log('Part 2 (payload):', parts[1]);
  console.log('Part 3 (signature):', parts[2].substring(0, 10) + '...');
  
  console.log('\n3. Verifying token...');
  const decoded = jwt.verify(token, JWT_SECRET);
  console.log('✅ SUCCESS: Token verified!');
  console.log('Decoded payload:', decoded);
  
  console.log('\n🎉 JWT IS WORKING PERFECTLY!');
  
} catch (error) {
  console.error('❌ FAILED: JWT Error:', error.message);
  console.error('Error details:', error);
}