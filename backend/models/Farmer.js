const mongoose = require('mongoose');

const farmerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone_number: { type: String },
  village: { type: String, required: true },
  land_size: { type: Number }, // in acres or standard unit
  crop_type: { type: String }, // e.g., 'Rice, Wheat'
  assigned_sakhi_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Farmer', farmerSchema);
