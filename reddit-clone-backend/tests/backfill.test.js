const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const Post = require('../models/Post');
const { backfillScores } = require('../scripts/backfillScores');
const { skipWithoutDatabase, useTestDatabase, createUser, createCommunity, createPost } = require('./helpers');

describe('score backfill', { skip: skipWithoutDatabase }, () => {
  useTestDatabase();

  test('posts created before the score field get a score from their voters', async () => {
    const [author, firstVoter, secondVoter, thirdVoter] = await Promise.all([1, 2, 3, 4].map(() => createUser()));
    const post = await createPost(author, await createCommunity(author));
    await Post.updateOne({ _id: post._id }, {
      upvotes: [firstVoter._id, secondVoter._id],
      downvotes: [thirdVoter._id],
      score: 0
    });

    await backfillScores();

    assert.equal((await Post.findById(post._id)).score, 1);
  });
});
