const express = require('express');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const smsService = require('../sms/smsService');
const Farmer = require('../models/Farmer');
const Visit = require('../models/Visit');
const Problem = require('../models/Problem');

const router = express.Router();

router.use(protect);
router.use(authorize('sakhi'));

// Sakhi Dashboard Data
router.get('/dashboard', async (req, res) => {
  try {
    const totalFarmers = await Farmer.countDocuments({ assigned_sakhi_id: req.user._id });
    
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0,0,0,0);
    
    const visitsThisMonth = await Visit.countDocuments({ 
      sakhi_id: req.user._id,
      visit_date: { $gte: startOfMonth }
    });

    // Simple diff for pending
    const pendingFarmers = Math.max(0, totalFarmers - visitsThisMonth);

    // Get Farmer List
    const farmers = await Farmer.find({ assigned_sakhi_id: req.user._id });

    res.json({ totalFarmers, visitsThisMonth, pendingFarmers, farmers });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Log a Visit (Single) with Image Upload
router.post('/visit', upload.single('photo'), async (req, res) => {
  try {
    const { farmer_id, visit_date, gps_location, advice_given, schemes_explained, problems_reported, voice_note_url } = req.body;
    
    // Parse arrays/JSON from FormData
    const parsedAdvice = JSON.parse(advice_given || '[]');
    const parsedSchemes = JSON.parse(schemes_explained || '[]');
    const parsedProblems = JSON.parse(problems_reported || '[]');
    const parsedGps = JSON.parse(gps_location || '{"lat":0,"lng":0}');

    let photo_url = req.file ? (req.file.location || req.file.path) : null;

    const visit = await Visit.create({
      sakhi_id: req.user._id,
      farmer_id,
      visit_date: visit_date || new Date(),
      gps_location: parsedGps,
      advice_given: parsedAdvice,
      schemes_explained: parsedSchemes,
      problems_reported: parsedProblems,
      photo_url,
      voice_note_url: voice_note_url || null
    });

    // If problems reported, create Problem entries
    if (parsedProblems && parsedProblems.length > 0) {
      for (let issue of parsedProblems) {
        await Problem.create({
          visit_id: visit._id,
          problem_category: issue,
          sakhi_id: req.user._id,
          farmer_id: farmer_id
        });
      }
    }

    // Trigger SMS to the farmer confirming the visit
    const farmer = await Farmer.findById(farmer_id);
    if (farmer && farmer.phone_number) {
      const adviceStr = parsedAdvice.join(', ') || 'General Checkup';
      const msg = `Vanakkam! Sakhi ${req.user.name} ungal vivasamai inru paarvittaar. Advice: ${adviceStr}. Adutta visit: 15 naal. — Agriculture Dept`;
      await smsService.sendSMS(farmer.phone_number, msg);
    }

    res.status(201).json(visit);
  } catch (error) {
    console.error('Visit Setup Error', error);
    res.status(500).json({ message: 'Server error saving visit' });
  }
});

// Sync offline visits mapping over array
router.post('/sync', async (req, res) => {
  try {
    const { visits } = req.body; // array of visit objects
    if (!visits || !Array.isArray(visits)) return res.status(400).json({ message: 'Invalid data format' });

    let syncedCount = 0;
    for (const v of visits) {
      const visit = await Visit.create({
        sakhi_id: req.user._id,
        farmer_id: v.farmer_id,
        visit_date: v.visit_date || new Date(),
        gps_location: v.gps_location,
        advice_given: v.advice_given || [],
        schemes_explained: v.schemes_explained || [],
        problems_reported: v.problems_reported || [],
        photo_url: v.photo_url,
        voice_note_url: v.voice_note_url,
        is_synced: true // Force synced status
      });
      syncedCount++;

      if (v.problems_reported && v.problems_reported.length > 0) {
        for (let issue of v.problems_reported) {
          await Problem.create({
            visit_id: visit._id,
            problem_category: issue,
            sakhi_id: req.user._id,
            farmer_id: v.farmer_id
          });
        }
      }
    }
    
    res.json({ message: 'Sync complete', syncedCount });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error during sync' });
  }
});

module.exports = router;
