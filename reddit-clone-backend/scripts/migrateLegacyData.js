require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const User = require('../models/User');
const Comment = require('../models/Comment');
const { backfillScores } = require('./backfillScores');

// Run with writes paused and a database backup. Default mode only inspects data.
async function migrateLegacyData({ apply = false } = {}) {
  const users = await User.collection.find({}, { projection: { email: 1 } }).toArray();
  const seen = new Set();
  const changes = [];
  for (const user of users) {
    if (typeof user.email !== 'string' || !user.email.trim()) {
      throw new Error('An account has no valid email. Resolve it before migration.');
    }
    const email = user.email.trim().toLowerCase();
    if (seen.has(email)) {
      throw new Error('Email addresses collide after normalization. Resolve duplicate accounts before migration.');
    }
    seen.add(email);
    if (email !== user.email) {
      changes.push({ updateOne: { filter: { _id: user._id }, update: { $set: { email } } } });
    }
  }
  const comments = await Comment.countDocuments({ deleted: { $exists: false } });
  if (apply) {
    if (changes.length) await User.collection.bulkWrite(changes);
    await Comment.updateMany({ deleted: { $exists: false } }, { $set: { deleted: false } });
    await backfillScores();
  }
  return { applied: apply, emailsToNormalize: changes.length, legacyComments: comments };
}

async function main() {
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI before migration.');
  await mongoose.connect(process.env.MONGO_URI);
  try { console.log(await migrateLegacyData({ apply: process.argv.includes('--apply') })); }
  finally { await mongoose.disconnect(); }
}

if (require.main === module) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { migrateLegacyData };
