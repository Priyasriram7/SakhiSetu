const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const User = require('../models/User');
const Visit = require('../models/Visit');
const Problem = require('../models/Problem');
const Farmer = require('../models/Farmer');

const router = express.Router();

router.use(protect);
router.use(authorize('officer', 'admin'));

// View Sakhi Activity for Officer's Block
router.get('/sakhis', async (req, res) => {
  try {
    const officerBlock = req.user.block;
    const sakhis = await User.find({ role: 'sakhi', block: officerBlock });
    
    // Attach visit counts (simple aggregation)
    const sakhiIds = sakhis.map(s => s._id);
    const visits = await Visit.aggregate([
      { $match: { sakhi_id: { $in: sakhiIds } } },
      { $group: { _id: '$sakhi_id', count: { $sum: 1 } } }
    ]);

    const result = sakhis.map(sakhi => {
      const v = visits.find(v => v._id.toString() === sakhi._id.toString());
      return { ...sakhi.toObject(), totalVisits: v ? v.count : 0 };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// View Problem Dashboard
router.get('/problems', async (req, res) => {
  try {
    const sakhisInBlock = await User.find({ role: 'sakhi', block: req.user.block }).select('_id');
    const sakhiIds = sakhisInBlock.map(s => s._id);

    const problems = await Problem.find({ sakhi_id: { $in: sakhiIds } })
      .populate('farmer_id', 'name village phone_number')
      .populate('sakhi_id', 'name phone_number')
      .sort('-createdAt');

    res.json(problems);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

const smsService = require('../sms/smsService');

// Broadcast SMS to all Sakhis in Officer's Block
router.post('/broadcast', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: 'Message content required' });

    const officerBlock = req.user.block;
    const sakhis = await User.find({ role: 'sakhi', block: officerBlock });
    
    if (sakhis.length === 0) return res.status(404).json({ message: 'No Sakhis found in your block' });

    for (const sakhi of sakhis) {
      if (sakhi.phone_number) {
        await smsService.sendSMS(sakhi.phone_number, `[Block Officer Broadcast] ${message}`);
      }
    }
    
    res.json({ message: `Broadcast sent to ${sakhis.length} Sakhis successfully` });
  } catch (error) {
    console.error('Broadcast error:', error);
    res.status(500).json({ message: 'Server error broadcasting SMS' });
  }
});

module.exports = router;
