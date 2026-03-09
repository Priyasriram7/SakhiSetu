const mongoose = require('mongoose');

const monthlyReportSchema = new mongoose.Schema({
  sakhi_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: Number, required: true }, // 1-12
  year: { type: Number, required: true },
  total_visits: { type: Number, default: 0 },
  farmers_visited: { type: Number, default: 0 },
  problems_reported: { type: Number, default: 0 },
  schemes_explained: { type: Number, default: 0 },
  officer_approved: { type: Boolean, default: false },
  approved_at: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('MonthlyReport', monthlyReportSchema);
