require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Post = require('../models/Post');

const scoreFromVoters = [{ $set: { score: { $subtract: [{ $size: '$upvotes' }, { $size: '$downvotes' }] } } }];

function backfillScores() {
  return Post.updateMany({}, scoreFromVoters, { updatePipeline: true });
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const { modifiedCount } = await backfillScores();
  console.log(`Updated the score of ${modifiedCount} posts`);
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { backfillScores };
