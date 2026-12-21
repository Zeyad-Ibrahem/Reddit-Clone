const { describe, test, before } = require('node:test');
const assert = require('node:assert/strict');
const Comment = require('../models/Comment');
const {
  skipWithoutDatabase,
  useTestApp,
  createUser,
  createCommunity,
  createPost,
  addMember
} = require('./helpers');

describe('comments', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  const people = {};
  let post;

  before(async () => {
    people.moderator = await createUser();
    people.member = await createUser();
    people.otherMember = await createUser();
    people.outsider = await createUser();
    const community = await createCommunity(people.moderator);
    await addMember(community, people.member);
    await addMember(community, people.otherMember);
    post = await createPost(people.member, community);
  });

  function comment(user, text, parentCommentId) {
    return app.api('POST', `/api/comments/post/${post._id}`, { user, body: { text, parentCommentId } });
  }

  test('a member can comment on a post', async () => {
    const response = await comment(people.member, 'Hello');
    assert.equal(response.status, 201);
    assert.equal(response.body.text, 'Hello');
  });

  test('a non-member cannot comment, even through the API', async () => {
    const response = await comment(people.outsider, 'Let me in');
    assert.equal(response.status, 403);
  });

  test('a whitespace-only comment is rejected with 400', async () => {
    const response = await comment(people.member, '    ');
    assert.equal(response.status, 400);
  });

  test('a comment over 10000 characters is rejected with 400', async () => {
    const response = await comment(people.member, 'a'.repeat(10001));
    assert.equal(response.status, 400);
  });

  test('only the author can edit a comment', async () => {
    const created = await comment(people.member, 'Original');
    const url = `/api/comments/${created.body._id}`;
    const denied = await app.api('PUT', url, { user: people.otherMember, body: { text: 'Hijacked' } });
    const allowed = await app.api('PUT', url, { user: people.member, body: { text: 'Edited' } });
    assert.equal(denied.status, 403);
    assert.equal(allowed.status, 200);
    assert.equal(allowed.body.text, 'Edited');
  });

  test('a regular member cannot remove someone else\'s comment', async () => {
    const created = await comment(people.member, 'Mine');
    const response = await app.api('DELETE', `/api/comments/${created.body._id}`, { user: people.otherMember });
    assert.equal(response.status, 403);
  });

  test('legacy comments without a deleted field can still be edited', async () => {
    const created = await comment(people.member, 'Legacy comment');
    const id = (await Comment.findById(created.body._id))._id;
    await Comment.collection.updateOne({ _id: id }, { $unset: { deleted: '' } });
    const response = await app.api('PUT', `/api/comments/${id}`, {
      user: people.member, body: { text: 'Updated legacy comment' }
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.text, 'Updated legacy comment');
  });

  test('the moderator removes a comment together with its whole reply thread', async () => {
    const root = await comment(people.member, 'Root');
    const reply = await comment(people.otherMember, 'Reply', root.body._id);
    const nested = await comment(people.member, 'Nested reply', reply.body._id);
    const response = await app.api('DELETE', `/api/comments/${root.body._id}`, { user: people.moderator });
    assert.equal(response.status, 200);
    const remaining = await Comment.countDocuments({ _id: { $in: [root.body._id, reply.body._id, nested.body._id] } });
    assert.equal(remaining, 0);
  });

  test('an author deleting a comment with replies leaves [deleted] and keeps the replies', async () => {
    const root = await comment(people.member, 'Soon gone');
    const reply = await comment(people.otherMember, 'Still here', root.body._id);

    const response = await app.api('DELETE', `/api/comments/${root.body._id}`, { user: people.member });
    const listed = (await app.api('GET', `/api/comments/post/${post._id}`)).body;
    const deleted = listed.find((item) => item._id === root.body._id);

    assert.equal(response.status, 200);
    assert.equal(deleted.text, '[deleted]');
    assert.equal(deleted.author, null);
    assert.ok(listed.some((item) => item._id === reply.body._id));
  });

  test('an author deleting a comment without replies removes it completely', async () => {
    const leaf = await comment(people.member, 'Leaf');
    await app.api('DELETE', `/api/comments/${leaf.body._id}`, { user: people.member });
    assert.equal(await Comment.countDocuments({ _id: leaf.body._id }), 0);
  });

  test('a deleted comment cannot be edited', async () => {
    const root = await comment(people.member, 'Original');
    await comment(people.otherMember, 'Reply', root.body._id);
    await app.api('DELETE', `/api/comments/${root.body._id}`, { user: people.member });
    const response = await app.api('PUT', `/api/comments/${root.body._id}`, { user: people.member, body: { text: 'Back' } });
    assert.equal(response.status, 404);
  });

  test('a malformed comment id returns 400', async () => {
    const response = await app.api('DELETE', '/api/comments/not-an-id', { user: people.member });
    assert.equal(response.status, 400);
  });
});
