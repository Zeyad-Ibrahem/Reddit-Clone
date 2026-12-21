const { describe, test, before } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const { skipWithoutDatabase, useTestApp, createUser, createCommunity, createPost } = require('./helpers');

const CONCURRENT_VOTERS = 20;
const VOTES_PER_VOTER = [1, -1, 0, 1, -1, 1, 0, -1];

describe('voting', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  let community;
  let author;

  before(async () => {
    author = await createUser();
    community = await createCommunity(author);
  });

  const vote = (post, user, value) => app.api('POST', `/api/posts/${post._id}/vote`, { user, body: { value } });

  test('voting requires authentication', async () => {
    const post = await createPost(author, community);
    const response = await app.api('POST', `/api/posts/${post._id}/vote`, { body: { value: 1 } });
    assert.equal(response.status, 401);
  });

  test('a vote value other than 1, -1 or 0 is rejected with 400', async () => {
    const post = await createPost(author, community);
    const voter = await createUser();
    for (const value of [2, '1', null, undefined]) {
      assert.equal((await vote(post, voter, value)).status, 400);
    }
  });

  test('an upvote raises the score and reports myVote', async () => {
    const post = await createPost(author, community);
    const response = await vote(post, await createUser(), 1);
    assert.equal(response.status, 200);
    assert.equal(response.body.score, 1);
    assert.equal(response.body.myVote, 1);
  });

  test('voting the same way twice counts once', async () => {
    const post = await createPost(author, community);
    const voter = await createUser();
    await vote(post, voter, 1);
    const response = await vote(post, voter, 1);
    assert.equal(response.body.score, 1);
  });

  test('switching from up to down moves the score by two', async () => {
    const post = await createPost(author, community);
    const voter = await createUser();
    await vote(post, voter, 1);
    const response = await vote(post, voter, -1);
    assert.equal(response.body.score, -1);
    assert.equal(response.body.myVote, -1);
  });

  test('clearing a vote returns the score to zero', async () => {
    const post = await createPost(author, community);
    const voter = await createUser();
    await vote(post, voter, -1);
    const response = await vote(post, voter, 0);
    assert.equal(response.body.score, 0);
    assert.equal(response.body.myVote, 0);
  });

  test('votes from different users add up', async () => {
    const post = await createPost(author, community);
    await vote(post, await createUser(), 1);
    await vote(post, await createUser(), 1);
    const response = await vote(post, await createUser(), -1);
    assert.equal(response.body.score, 1);
  });

  test('a malformed post id returns 400 and an unknown post returns 404', async () => {
    const voter = await createUser();
    const malformed = await app.api('POST', '/api/posts/not-an-id/vote', { user: voter, body: { value: 1 } });
    const unknown = await app.api('POST', `/api/posts/${new mongoose.Types.ObjectId()}/vote`, {
      user: voter,
      body: { value: 1 }
    });
    assert.equal(malformed.status, 400);
    assert.equal(unknown.status, 404);
  });

  test('simultaneous votes never give a user two votes and the score always matches the voters', async () => {
    const post = await createPost(author, community);
    const voters = await Promise.all(Array.from({ length: CONCURRENT_VOTERS }, () => createUser()));

    await Promise.all(voters.flatMap((voter) => VOTES_PER_VOTER.map((value) => vote(post, voter, value))));

    const saved = await Post.findById(post._id);
    const everyone = [...saved.upvotes, ...saved.downvotes].map(String);
    assert.equal(new Set(everyone).size, everyone.length);
    assert.equal(saved.score, saved.upvotes.length - saved.downvotes.length);
  });

  test('the post list reports score and myVote and never lists voters', async () => {
    const post = await createPost(author, community, 'Visible vote post');
    const voter = await createUser();
    await vote(post, voter, 1);

    const response = await app.api('GET', `/api/posts/community/${community._id}`, { user: voter });
    const listed = response.body.posts.find((item) => item._id === post._id.toString());
    assert.equal(listed.score, 1);
    assert.equal(listed.myVote, 1);
    assert.equal(listed.upvotes, undefined);
    assert.equal(listed.downvotes, undefined);
  });

  test('anonymous viewers see myVote as zero', async () => {
    const post = await createPost(author, community);
    await vote(post, await createUser(), 1);
    const response = await app.api('GET', `/api/posts/${post._id}`);
    assert.equal(response.body.score, 1);
    assert.equal(response.body.myVote, 0);
  });

  test('Top sorts by score and pages through every post exactly once', async () => {
    const topCommunity = await createCommunity(author);
    const scores = [3, 7, 1, 5, 9, 2, 8, 4, 6, 0, -1, 10];
    const posts = await Promise.all(scores.map((_, index) => createPost(author, topCommunity, `Post ${index}`)));
    await Promise.all(posts.map((post, index) => Post.updateOne({ _id: post._id }, { score: scores[index] })));

    const first = await app.api('GET', `/api/posts/community/${topCommunity._id}?sort=top&page=1`);
    const second = await app.api('GET', `/api/posts/community/${topCommunity._id}?sort=top&page=2`);
    const listedScores = [...first.body.posts, ...second.body.posts].map((post) => post.score);

    assert.equal(first.body.totalPages, 2);
    assert.deepEqual(listedScores, [...scores].sort((a, b) => b - a));
  });
});
