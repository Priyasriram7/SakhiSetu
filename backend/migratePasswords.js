/**
 * migratePasswords.js
 * -------------------
 * One-time migration: sets a default password for all existing users
 * who don't yet have one, and optionally assigns a username.
 *
 * Default password logic:
 *   - Admin   → "Admin@123"
 *   - Officer → "Officer@123"
 *   - Sakhi   → "Sakhi@" + last 4 digits of their phone number
 *               (e.g. phone 9876543210 → "Sakhi@3210")
 *
 * Run once:  node migratePasswords.js
 * Delete this file afterwards for security.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const User     = require('./models/User');

const MONGO_URI = process.env.MONGO_URI;

async function migrate() {
  await mongoose.connect(MONGO_URI);
  console.log('✅  Connected to MongoDB\n');

  const users = await User.find({ password: { $exists: false } });

  if (users.length === 0) {
    console.log('ℹ️  No users without passwords found. Nothing to migrate.');
    await mongoose.disconnect();
    return;
  }

  console.log(`Found ${users.length} user(s) to migrate:\n`);

  let updated = 0;
  for (const user of users) {
    // Build default password
    let plainPassword;
    if (user.role === 'admin') {
      plainPassword = 'Admin@123';
    } else if (user.role === 'officer') {
      plainPassword = 'Officer@123';
    } else {
      // Sakhi: use last 4 digits of phone
      const last4 = (user.phone_number || '0000').slice(-4);
      plainPassword = `Sakhi@${last4}`;
    }

    // Build default username if missing (role_phone_last6)
    if (!user.username) {
      const phoneSuffix = (user.phone_number || '000000').slice(-6);
      user.username = `${user.role}_${phoneSuffix}`;
    }

    const hashed = await bcrypt.hash(plainPassword, 10);
    user.password = hashed;

    // Use updateOne to bypass pre-save hook (password already hashed above)
    await User.updateOne(
      { _id: user._id },
      { $set: { password: hashed, username: user.username } }
    );

    console.log(
      `  [${user.role.toUpperCase()}] ${user.name.padEnd(20)} → username: ${user.username.padEnd(20)} password: ${plainPassword}`
    );
    updated++;
  }

  console.log(`\n✅  Migration complete — ${updated} user(s) updated.`);
  console.log('⚠️  Ask users to change their password after first login!');
  console.log('🗑️  Delete this file (migratePasswords.js) when done.\n');

  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
