const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'moneywise.app12@gmail.com',     // 🔁 your NEW gmail
    pass: 'owuwkvlolemomjls'                 // 🔁 16-digit app password
  }
});

const sendOtpEmail = async (to, otp) => {
  await transporter.sendMail({
    from: 'MoneyWise <moneywise.project@gmail.com>',
    to,
    subject: 'MoneyWise Login OTP',
    html: `
      <h2>MoneyWise OTP</h2>
      <p>Your OTP is:</p>
      <h1>${otp}</h1>
      <p>Valid for 5 minutes</p>
    `
  });
};

module.exports = sendOtpEmail;
