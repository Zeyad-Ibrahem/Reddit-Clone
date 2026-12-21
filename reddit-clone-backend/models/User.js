const mongoose = require('mongoose');

const RESERVED_USERNAMES = ['profile'];

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    match: [/^\w{3,20}$/, 'Usernames must be 3-20 letters, numbers or underscores'],
    validate: {
      validator: (username) => !RESERVED_USERNAMES.includes(username.toLowerCase()),
      message: 'That username is reserved'
    }
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: true,
    select: false
  },
  avatar: {
    type: String,
    default: ''
  },
  bio: {
    type: String,
    default: '',
    trim: true,
    maxlength: [300, 'Bios can be at most 300 characters']
  }
}, { timestamps: true });

userSchema.methods.toAccountJSON = function toAccountJSON() {
  const { _id, username, email, avatar, bio } = this;
  return { _id, username, email, avatar, bio };
};

module.exports = mongoose.model('User', userSchema);
