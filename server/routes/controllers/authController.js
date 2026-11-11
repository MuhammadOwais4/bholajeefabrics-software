const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ─── SIGNUP ───────────────────────────────────────────────────────────────────
exports.signup = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    // Required fields check
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    // Password length check
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Role validation
    const validRoles = ['user', 'admin', 'developer'];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    // Duplicate email check
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    // Duplicate username check
    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = new User({
      username,
      email,
      password: hashedPassword,
      role: role || 'user',
    });

    await user.save();

    res.status(201).json({
      message: 'User created successfully',
      role: user.role,
      userId: user._id,
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Error creating user', error: error.message });
  }
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Required fields check
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    // Find user by username
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    // Password verify karo (yeh pehle missing tha!)
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    // JWT token — 10 minutes expire
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.SECURE_KEY,
      { expiresIn: '10m' }
    );

    res.json({
      message: 'Login successful',
      token,
      role: user.role,
      userId: user._id,
      expiresIn: 600, // seconds — frontend ke liye
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Error logging in', error: error.message });
  }
};

// ─── CHANGE PASSWORD ──────────────────────────────────────────────────────────
// Logged-in user apna password change kare. verifyToken middleware req.user set karta hai.
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from current password' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Purana password verify karo
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // Naya password hash karke save karo
    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Error changing password', error: error.message });
  }
};

// ─── GET ALL USERS ────────────────────────────────────────────────────────────
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({}, '-password'); // password exclude
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Error fetching users', error: error.message });
  }
};

// ─── TOKEN REFRESH ────────────────────────────────────────────────────────────
// Frontend yeh call karega jab user active ho aur token expire hone wala ho
exports.refreshToken = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const oldToken = authHeader.split(' ')[1];

    // Purana token verify karo (expired bhi allow — sirf signature check)
    let decoded;
    try {
      decoded = jwt.verify(oldToken, process.env.SECURE_KEY);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        // Expired token se bhi userId/role nikal sakte hain
        decoded = jwt.decode(oldToken);
      } else {
        return res.status(401).json({ message: 'Invalid token' });
      }
    }

    // User DB mein exist karta hai check karo
    const user = await User.findById(decoded.userId, '-password');
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Naya token banao
    const newToken = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.SECURE_KEY,
      { expiresIn: '10m' }
    );

    res.json({
      message: 'Token refreshed',
      token: newToken,
      role: user.role,
      userId: user._id,
      expiresIn: 600,
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({ message: 'Error refreshing token', error: error.message });
  }
};