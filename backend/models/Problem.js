const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema({
  visit_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit', required: true },
  problem_category: { type: String, required: true }, // e.g., 'Pest attack', 'Drought'
  status: { type: String, enum: ['new', 'in_progress', 'resolved'], default: 'new' },
  sakhi_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  farmer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Farmer' }
}, { timestamps: true });

module.exports = mongoose.model('Problem', problemSchema);
