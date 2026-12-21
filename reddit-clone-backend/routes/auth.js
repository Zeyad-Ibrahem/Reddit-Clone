const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { signToken } = require('../utils/tokens');

const router = express.Router();
const MIN_PASSWORD_LENGTH = 8;
const SALT_ROUNDS = 10;

router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ message: `Passwords must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }

  await User.create({ username, email, password: await bcrypt.hash(password, SALT_ROUNDS) });
  res.status(201).json({ message: 'Account created' });
});

router.post('/login', async (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase();
  const password = String(req.body.password ?? '');

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({ token: signToken(user), user: user.toAccountJSON() });
});

module.exports = router;
