const express = require('express');
const User = require('../models/User');
const Community = require('../models/Community');

const router = express.Router();
const RESULT_LIMIT = 5;

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!query) return res.json({ users: [], communities: [] });

  const pattern = new RegExp(escapeRegex(query), 'i');
  const [users, communities] = await Promise.all([
    User.find({ username: pattern }).select('username avatar').limit(RESULT_LIMIT),
    Community.find({ name: pattern }).select('name').limit(RESULT_LIMIT)
  ]);

  res.json({ users, communities });
});

module.exports = router;
