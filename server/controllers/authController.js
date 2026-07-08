const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Otp = require('../models/Otp');
const { sendOtpEmail } = require('../services/email');

// Helper to generate access token (15 mins)
const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
};

// Helper to generate refresh token (7 days)
const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * @desc    Request login OTP
 * @route   POST /api/auth/request-otp
 * @access  Public
 */
const requestOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // For security, don't reveal if user exists or not, but for our app, we can display a helpful message
      return res.status(404).json({ message: 'Employee email not found in records' });
    }

    // Generate 6-digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const salt = await bcrypt.genSalt(10);
    const otpCodeHash = await bcrypt.hash(otpCode, salt);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Remove existing OTPs for this email
    await Otp.deleteMany({ email: email.toLowerCase() });

    // Save new OTP
    await Otp.create({
      email: email.toLowerCase(),
      otpCodeHash,
      expiresAt,
    });

    // Send OTP via Email
    await sendOtpEmail(user.email, otpCode);

    res.status(200).json({ message: 'OTP sent successfully to your registered email' });
  } catch (error) {
    console.error('Error in requestOtp:', error);
    res.status(500).json({ message: 'Error generating OTP' });
  }
};

/**
 * @desc    Verify OTP and log in
 * @route   POST /api/auth/verify-otp
 * @access  Public
 */
const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ message: 'Email and OTP are required' });
  }

  try {
    const emailLower = email.toLowerCase().trim();
    const otpRecord = await Otp.findOne({ email: emailLower });
    
    if (!otpRecord) {
      return res.status(400).json({ message: 'OTP expired or not requested. Please try again.' });
    }

    // Check attempts limit
    if (otpRecord.attemptsCount >= 3) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({ message: 'Too many incorrect attempts. Please request a new OTP.' });
    }

    // Compare code
    const isMatch = await bcrypt.compare(otp, otpRecord.otpCodeHash);
    if (!isMatch) {
      otpRecord.attemptsCount += 1;
      await otpRecord.save();
      return res.status(400).json({ message: 'Invalid OTP code' });
    }

    // Fetch User
    const user = await User.findOne({ email: emailLower });
    if (!user) {
      return res.status(404).json({ message: 'User record not found' });
    }

    // Fetch Employee profile
    const employee = await Employee.findOne({ user: user._id })
      .populate('department')
      .populate('position');

    // Clean up OTP record
    await Otp.deleteOne({ _id: otpRecord._id });

    // Tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Set Refresh Token as HTTP-Only Cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });

    res.status(200).json({
      message: 'Login successful',
      accessToken,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        employeeProfile: employee,
      },
    });
  } catch (error) {
    console.error('Error in verifyOtp:', error);
    res.status(500).json({ message: 'Error verifying OTP' });
  }
};

/**
 * @desc    Fallback Login using Email & Password
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginWithPassword = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const emailLower = email.toLowerCase().trim();
    const user = await User.findOne({ email: emailLower });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const employee = await Employee.findOne({ user: user._id })
      .populate('department')
      .populate('position');

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Set Refresh Token cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });

    res.status(200).json({
      message: 'Login successful',
      accessToken,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        employeeProfile: employee,
      },
    });
  } catch (error) {
    console.error('Error in loginWithPassword:', error);
    res.status(500).json({ message: 'Error signing in' });
  }
};

/**
 * @desc    Silent Refresh Access Token
 * @route   POST /api/auth/refresh
 * @access  Public (HTTP-Only Cookie reads)
 */
const refreshAccessToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ message: 'No refresh token provided, login required' });
  }

  try {
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'Session expired, user not found' });
    }

    const employee = await Employee.findOne({ user: user._id })
      .populate('department')
      .populate('position');

    const accessToken = generateAccessToken(user);

    res.status(200).json({
      accessToken,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        employeeProfile: employee,
      },
    });
  } catch (error) {
    console.error('Error in refreshAccessToken:', error.message);
    return res.status(401).json({ message: 'Session expired, please login again' });
  }
};

/**
 * @desc    Logout User & clear cookie
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = async (req, res) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
  res.status(200).json({ message: 'Logged out successfully' });
};

module.exports = {
  requestOtp,
  verifyOtp,
  loginWithPassword,
  refreshAccessToken,
  logout,
};
