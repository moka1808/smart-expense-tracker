const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  phone: String,
  password: String,
  role: {
    type: String,
    default: 'user'
  },
  active: {
  type: Boolean,
  default: true
},


  // 🔐 OTP
  otp: String,
  otpExpires: Date

}, { timestamps: true }); // createdAt included

module.exports = mongoose.model('User', userSchema);
