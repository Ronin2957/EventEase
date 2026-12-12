const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, getSecret } = require('../middleware/auth');

const router = express.Router();

const generateToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, getSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const serializeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department,
  collegeId: user.collegeId,
  phone: user.phone,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role, department, collegeId, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    // Public registration permits student or organizer; admin accounts are managed by admins
    const allowedRole = role === 'organizer' ? 'organizer' : 'student';

    const user = await User.create({
      name,
      email,
      password,
      role: allowedRole,
      department: department || 'General',
      collegeId: collegeId || '',
      phone: phone || '',
    });

    await Notification.create({
      user: user._id,
      title: 'Welcome to EventEase!',
      message:
        allowedRole === 'organizer'
          ? 'Your organizer account is ready. Create your first campus event for admin approval.'
          : 'Your student account is ready. Explore approved campus events and register in one click.',
      type: 'info',
    });

    const token = generateToken(user);
    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account has been deactivated. Contact the platform administrator.',
      });
    }

    const token = generateToken(user);
    res.json({
      message: 'Login successful.',
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: serializeUser(req.user) });
});

// PUT /api/auth/me
router.put('/me', protect, async (req, res, next) => {
  try {
    const { name, department, collegeId, phone } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (department !== undefined) updates.department = department;
    if (collegeId !== undefined) updates.collegeId = collegeId;
    if (phone !== undefined) updates.phone = phone;

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({
      message: 'Profile updated successfully.',
      user: serializeUser(updated),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
