const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  phone_number: { type: String, required: true, unique: true },
  username:     { type: String, unique: true, sparse: true }, // optional; used for non-phone login
  password:     { type: String, required: true },
  role:         { type: String, enum: ['admin', 'officer', 'sakhi'], required: true },
  name:         { type: String, required: true },
  district:     { type: String },
  block:        { type: String },
  village:      { type: String },
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare plaintext password with hash
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

