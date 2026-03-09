const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// ── Helper: generate JWT ─────────────────────────────────────
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretjwtkey_sakhisetu', { expiresIn: '30d' });

// @route   POST /api/auth/login
// @desc    Login with username+password OR phone_number+password (Sakhi dual-mode)
// @access  Public
router.post('/login', async (req, res) => {
  const { identifier, password } = req.body;
  // 'identifier' can be a username OR a phone number

  if (!identifier || !password) {
    return res.status(400).json({ message: 'Please provide username/phone and password' });
  }

  try {
    // Try username first, then phone_number
    const user = await User.findOne({
      $or: [{ username: identifier }, { phone_number: identifier }]
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      _id:          user._id,
      name:         user.name,
      role:         user.role,
      phone_number: user.phone_number,
      username:     user.username,
      token:        generateToken(user._id),
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;

