const axios = require('axios');

class SMSService {
  constructor() {
    this.authKey = process.env.MSG91_AUTH_KEY;
    this.senderId = process.env.MSG91_SENDER_ID || 'SAKHI';
    this.route = process.env.MSG91_ROUTE || '4'; // Route 4 = Transactional
    this.isConfigured = !!this.authKey;

    if (!this.isConfigured) {
      console.warn('⚠️  MSG91 is not configured. SMS will be logged to console.');
    } else {
      console.log('✅  MSG91 SMS Service Initialized');
    }
  }

  async sendSMS(to, message) {
    // Normalize phone: strip leading 0 or +91, ensure 10-digit with country code
    const normalized = to.replace(/\D/g, '');
    const phone = normalized.length === 10 ? `91${normalized}` : normalized;

    if (!this.isConfigured) {
      console.log(`\n--- [MOCK SMS to ${phone}] ---`);
      console.log(message);
      console.log('-----------------------------\n');
      return { success: true, mock: true };
    }

    try {
      const url = 'https://api.msg91.com/api/v5/flow/';
      const payload = {
        template_id: undefined, // For simple transactional SMS we use sendhttp
      };

      // Using MSG91 sendhttp V2 API (simpler for transactional plain text)
      const response = await axios.get('https://api.msg91.com/api/sendhttp.php', {
        params: {
          authkey: this.authKey,
          mobiles: phone,
          message: message,
          sender: this.senderId,
          route: this.route,
          country: 91,
        },
      });

      console.log(`[MSG91 SMS SENT] to ${phone} | Response: ${response.data}`);
      return { success: true, response: response.data };
    } catch (error) {
      console.error(`[MSG91 SMS ERROR] Failed to send to ${phone}:`, error.message);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new SMSService();
