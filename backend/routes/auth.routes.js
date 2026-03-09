const express = require('express');
const router = express.Router();
const User = require('../models/users.model');
const sendOtpEmail = require('../utils/mailer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = 'your-super-secret-key-change-this-in-production';

let otpStore = {};

// ================= REGISTER =================
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = new User({
      name,
      email,
      phone: phone || '',
      password: hashedPassword,
      role: 'user',
      active: true
    });

    await newUser.save();

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: newUser._id.toString(),
        email: newUser.email, 
        role: newUser.role 
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Return user data
    const userData = {
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: newUser.role,
      active: newUser.active,
      createdAt: newUser.createdAt,
      updatedAt: newUser.updatedAt
    };

    res.status(201).json({
      message: 'Registration successful',
      token: token,
      user: userData
    });

  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ================= LOGIN =================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('Login attempt for:', email);

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    console.log('User found:', user.email, 'Role:', user.role);

    // Check password - HANDLE BOTH PLAIN TEXT AND BCRYPT
    let isPasswordValid = false;
    
    if (user.password.startsWith('$2')) {
      // Password is hashed with bcrypt
      isPasswordValid = await bcrypt.compare(password, user.password);
      console.log('Using bcrypt comparison');
    } else {
      // Password is plain text (for existing users)
      isPasswordValid = (user.password === password);
      console.log('Using plain text comparison');
      
      // If login successful, hash the password for next time
      if (isPasswordValid) {
        console.log('Login successful with plain text, hashing password...');
        const hashedPassword = await bcrypt.hash(password, 10);
        user.password = hashedPassword;
        await user.save();
        console.log('Password hashed and saved');
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    console.log('Password valid, checking role...');

    // 🔐 ADMIN → DIRECT LOGIN WITH TOKEN
    if (user.role === 'admin') {
      console.log('Admin login detected');
      const token = jwt.sign(
        { 
          userId: user._id.toString(),
          email: user.email, 
          role: user.role 
        },
        JWT_SECRET,
        { expiresIn: '7d' }
      );
      
      return res.json({
        message: 'Admin login successful',
        token: token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          active: user.active,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      });
    }

    // 👤 USER → SEND OTP
    console.log('Regular user, generating OTP...');
    const otp = Math.floor(100000 + Math.random() * 900000);
    otpStore[email] = { otp, userId: user._id.toString() };

    // Send OTP email
    try {
      await sendOtpEmail(email, otp);
      console.log('OTP email sent successfully');
    } catch (emailErr) {
      console.log('Email error (but continuing):', emailErr.message);
    }

    res.json({
      message: 'OTP sent to email',
      email: email,
      success: true
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ 
      message: 'Server error', 
      error: err.message
    });
  }
});

// ================= VERIFY OTP =================
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    console.log('OTP verification for:', email);

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email or OTP missing' });
    }

    if (!otpStore[email]) {
      return res.status(400).json({ message: 'OTP expired. Login again.' });
    }

    const storedData = otpStore[email];
    
    if (String(storedData.otp) !== String(otp)) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    const user = await User.findById(storedData.userId);
    
    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    // ✅ Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id.toString(), 
        email: user.email, 
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    delete otpStore[email];

    console.log('OTP verified successfully for:', user.email);

    res.json({
      success: true,
      message: 'Login successful',
      token: token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        active: user.active,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });

  } catch (err) {
    console.error('OTP verification error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Debug endpoint to check OTP store
router.get('/debug-otp/:email', (req, res) => {
  const email = req.params.email;
  const otpData = otpStore[email];
  
  res.json({
    email: email,
    hasOtp: !!otpData,
    otpData: otpData,
    otpStoreKeys: Object.keys(otpStore)
  });
});

// ================= FORGOT PASSWORD =================
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000);
    otpStore[email] = { otp, userId: user._id.toString(), type: 'password-reset' };
    
    // Send OTP email
    await sendOtpEmail(email, otp);
    
    res.json({
      success: true,
      message: 'OTP sent for password reset',
      email: email
    });
    
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ================= RESET PASSWORD =================
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    if (!otpStore[email] || otpStore[email].type !== 'password-reset') {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }
    
    if (String(otpStore[email].otp) !== String(otp)) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }
    
    const user = await User.findById(otpStore[email].userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();
    
    delete otpStore[email];
    
    res.json({
      success: true,
      message: 'Password reset successful'
    });
    
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
module.exports.JWT_SECRET = JWT_SECRET;