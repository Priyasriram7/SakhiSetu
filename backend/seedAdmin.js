const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sakhisetu')
  .then(async () => {
    console.log('MongoDB Connected. Seeding Admin...');

    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      await User.create({
        name: 'Super Admin',
        username: 'admin',
        phone_number: '9999999999',
        password: 'Admin@123',
        role: 'admin',
        district: 'HQ',
        block: 'HQ',
      });
      console.log('✅ Admin user created.');
      console.log('   Username : admin');
      console.log('   Password : Admin@123');
    } else {
      console.log('ℹ️  Admin user already exists. Login with username: admin / password: Admin@123');
    }

    process.exit();
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
