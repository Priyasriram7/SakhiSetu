const mongoose = require('mongoose');

const visitSchema = new mongoose.Schema({
  sakhi_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  farmer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Farmer', required: true },
  visit_date: { type: Date, default: Date.now },
  gps_location: {
    lat: Number,
    lng: Number
  },
  advice_given: [{ type: String }],
  schemes_explained: [{ type: String }],
  problems_reported: [{ type: String }],
  photo_url: { type: String },
  voice_note_url: { type: String },
  is_synced: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Visit', visitSchema);
