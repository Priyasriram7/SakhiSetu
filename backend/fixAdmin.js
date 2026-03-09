const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sakhisetu')
    .then(async () => {
        console.log('Connected. Patching admin...');

        const hashed = await bcrypt.hash('Admin@123', 10);

        // Use updateOne directly on the collection to bypass required-field validation
        const db = mongoose.connection.db;
        const result = await db.collection('users').updateOne(
            { role: 'admin' },
            { $set: { username: 'admin', password: hashed } }
        );

        console.log('Matched:', result.matchedCount, '| Modified:', result.modifiedCount);
        if (result.modifiedCount > 0) {
            console.log('\n✅ Admin patched!');
        } else {
            console.log('\nℹ️  Nothing changed (admin may already have username+password).');
        }

        console.log('\nLogin credentials:');
        console.log('  Username : admin        OR  phone: 9999999999');
        console.log('  Password : Admin@123');

        process.exit();
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
