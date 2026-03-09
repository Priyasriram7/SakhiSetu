const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const User = require('../models/User');
const Farmer = require('../models/Farmer');
const Scheme = require('../models/Scheme');
const Visit = require('../models/Visit');

const router = express.Router();

router.use(protect);
router.use(authorize('admin'));

// Register Officer
router.post('/register-officer', async (req, res) => {
  try {
    const { phone_number, username, password, name, district, block } = req.body;
    if (!password) return res.status(400).json({ message: 'Password is required' });
    if (!username) return res.status(400).json({ message: 'Username is required for Officers' });

    let existing = await User.findOne({ $or: [{ phone_number }, { username }] });
    if (existing) return res.status(400).json({ message: 'User already exists' });

    const user = await User.create({ phone_number, username, password, name, role: 'officer', district, block });
    res.status(201).json({ _id: user._id, name: user.name, username: user.username, role: user.role });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Register Sakhi
// Sakhi can login with phone_number OR username — both are supported
router.post('/register-sakhi', async (req, res) => {
  try {
    const { phone_number, username, password, name, village, block } = req.body;
    if (!password) return res.status(400).json({ message: 'Password is required' });

    let existing = await User.findOne({ $or: [{ phone_number }, ...(username ? [{ username }] : [])] });
    if (existing) return res.status(400).json({ message: 'User already exists' });

    const user = await User.create({ phone_number, username: username || undefined, password, name, role: 'sakhi', village, block });
    res.status(201).json({ _id: user._id, name: user.name, username: user.username, phone_number: user.phone_number, role: user.role });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Register Farmer
router.post('/register-farmer', async (req, res) => {
  try {
    const { name, village, land_size, crop_type, phone_number, assigned_sakhi_id } = req.body;
    const farmer = await Farmer.create({ name, village, land_size, crop_type, phone_number, assigned_sakhi_id });
    res.status(201).json(farmer);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Manage Schemes
router.post('/schemes', async (req, res) => {
  try {
    const { name, description } = req.body;
    const scheme = await Scheme.create({ name, description });
    res.status(201).json(scheme);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});
router.get('/schemes', async (req, res) => {
  try {
    const schemes = await Scheme.find({});
    res.json(schemes);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Dashboard Stats
router.get('/dashboard', async (req, res) => {
  try {
    const totalSakhis = await User.countDocuments({ role: 'sakhi' });
    const totalVisits = await Visit.countDocuments();
    const totalFarmers = await Farmer.countDocuments();
    
    res.json({ totalSakhis, totalVisits, totalFarmers });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
