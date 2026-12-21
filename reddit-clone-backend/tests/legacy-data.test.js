const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { skipWithoutDatabase, useTestApp, createUser, createCommunity, createPost } = require('./helpers');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { migrateLegacyData } = require('../scripts/migrateLegacyData');

describe('legacy data migration', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  test('dry run preserves data; apply restores old login, comments, and scores', async () => {
    await app.api('POST', '/api/auth/register', {
      body: { username: 'legacyaccount', email: 'legacy@example.test', password: 'longenough' }
    });
    const user = await User.findOne({ username: 'legacyaccount' });
    await User.collection.updateOne({ _id: user._id }, { $set: { email: 'Legacy@Example.Test' } });
    const post = await createPost(user, await createCommunity(user));
    await Post.collection.updateOne({ _id: post._id }, { $unset: { score: '' }, $set: { upvotes: [user._id] } });
    const comment = await Comment.create({ author: user._id, post: post._id, text: 'Legacy' });
    await Comment.collection.updateOne({ _id: comment._id }, { $unset: { deleted: '' } });
    const dry = await migrateLegacyData();
    assert.equal(dry.applied, false);
    assert.equal(dry.emailsToNormalize, 1);
    assert.equal((await User.collection.findOne({ _id: user._id })).email, 'Legacy@Example.Test');
    assert.equal((await app.api('POST', '/api/auth/login', { body: { email: 'legacy@example.test', password: 'longenough' } })).status, 401);
    await migrateLegacyData({ apply: true });
    assert.equal((await app.api('POST', '/api/auth/login', { body: { email: 'legacy@example.test', password: 'longenough' } })).status, 200);
    assert.equal((await Comment.findById(comment._id)).deleted, false);
    assert.equal((await Post.findById(post._id)).score, 1);
    assert.equal((await migrateLegacyData()).emailsToNormalize, 0);
  });
  test('email collisions stop the migration before any writes', async () => {
    const a = await createUser('collisionone');
    const b = await createUser('collisiontwo');
    await User.collection.updateOne({ _id: a._id }, { $set: { email: 'Collision@Example.Test' } });
    await User.collection.updateOne({ _id: b._id }, { $set: { email: 'collision@example.test' } });
    await assert.rejects(migrateLegacyData({ apply: true }), /collide/);
    assert.equal((await User.collection.findOne({ _id: a._id })).email, 'Collision@Example.Test');
  });
});
