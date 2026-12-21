const { describe, test, before } = require('node:test');
const assert = require('node:assert/strict');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { skipWithoutDatabase, useTestApp, createUser, createCommunity, createPost, addMember } = require('./helpers');

describe('post moderation', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  const people = {};
  let community;

  before(async () => {
    people.moderator = await createUser();
    people.author = await createUser();
    people.member = await createUser();
    community = await createCommunity(people.moderator);
    await addMember(community, people.author);
    await addMember(community, people.member);
  });

  const remove = (post, user) => app.api('DELETE', `/api/posts/${post._id}`, { user });

  test('the author can delete their own post', async () => {
    const post = await createPost(people.author, community);
    assert.equal((await remove(post, people.author)).status, 200);
    assert.equal(await Post.countDocuments({ _id: post._id }), 0);
  });

  test('the community creator can remove any post in the community', async () => {
    const post = await createPost(people.author, community);
    assert.equal((await remove(post, people.moderator)).status, 200);
  });

  test('a regular member cannot remove someone else\'s post', async () => {
    const post = await createPost(people.author, community);
    assert.equal((await remove(post, people.member)).status, 403);
    assert.equal(await Post.countDocuments({ _id: post._id }), 1);
  });

  test('the creator of a different community cannot remove the post', async () => {
    const otherModerator = await createUser();
    await createCommunity(otherModerator);
    const post = await createPost(people.author, community);
    assert.equal((await remove(post, otherModerator)).status, 403);
  });

  test('removing a post removes its comments too', async () => {
    const post = await createPost(people.author, community);
    await Comment.create({ text: 'Attached', author: people.member._id, post: post._id });
    await remove(post, people.moderator);
    assert.equal(await Comment.countDocuments({ post: post._id }), 0);
  });

  test('only the author can edit a post', async () => {
    const post = await createPost(people.author, community);
    const denied = await app.api('PUT', `/api/posts/${post._id}`, { user: people.moderator, body: { title: 'Hijacked' } });
    const allowed = await app.api('PUT', `/api/posts/${post._id}`, { user: people.author, body: { title: 'Edited' } });
    assert.equal(denied.status, 403);
    assert.equal(allowed.body.title, 'Edited');
  });
});
