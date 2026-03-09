const cron = require('node-cron');
const User = require('../models/User');
const Visit = require('../models/Visit');
const MonthlyReport = require('../models/MonthlyReport');
const smsService = require('../sms/smsService');

// Run on the last day of each month at 23:59
// Cron Expression: 59 23 28-31 * *
const setupCronJobs = () => {
  cron.schedule('59 23 28-31 * *', async () => {
    // Check if tomorrow is the first day of the month
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    if (tomorrow.getDate() === 1) {
      console.log('--- RUNNING MONTHLY SAKHI REPORT GENERATION ---');
      await generateMonthlyReports(today.getMonth() + 1, today.getFullYear());
    }
  });
  console.log('Cron Job Initialized: Monthly Reports (End of Month at 23:59)');
};

const generateMonthlyReports = async (month, year) => {
  try {
    const sakhis = await User.find({ role: 'sakhi' });
    
    // Start of current month to end of current month
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    for (const sakhi of sakhis) {
      const visits = await Visit.find({
        sakhi_id: sakhi._id,
        visit_date: { $gte: startOfMonth, $lte: endOfMonth }
      });

      const uniqueFarmers = new Set(visits.map(v => v.farmer_id.toString()));
      
      let totalProblems = 0;
      let totalSchemes = 0;
      visits.forEach(v => {
        totalProblems += v.problems_reported ? v.problems_reported.length : 0;
        totalSchemes += v.schemes_explained ? v.schemes_explained.length : 0;
      });

      const report = await MonthlyReport.create({
        sakhi_id: sakhi._id,
        month,
        year,
        total_visits: visits.length,
        farmers_visited: uniqueFarmers.size,
        problems_reported: totalProblems,
        schemes_explained: totalSchemes
      });
      
      console.log(`Generated Report for Sakhi ${sakhi.name}: ${visits.length} visits`);

      // Notify the Block Officer
      if (sakhi.block) {
        const officers = await User.find({ role: 'officer', block: sakhi.block });
        for (const officer of officers) {
          await smsService.sendSMS(officer.phone_number, `SakhiSetu Alert: Sakhi ${sakhi.name}'s monthly report for ${month}/${year} is ready for approval.`);
        }
      }
    }
  } catch (error) {
    console.error('Error in Monthly Report Cron Job:', error);
  }
};

module.exports = setupCronJobs;
