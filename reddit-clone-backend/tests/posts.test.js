const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const cloudinary = require('cloudinary').v2;
const Comment = require('../models/Comment');
const { skipWithoutDatabase, useTestApp, createUser, createCommunity, createPost } = require('./helpers');

describe('posts', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  const originalDestroy = cloudinary.uploader.destroy;
  const destroyed = [];
  let author;
  let joined;
  let notJoined;

  before(async () => {
    cloudinary.uploader.destroy = async (publicId, options) => { destroyed.push({ publicId, ...options }); };
    author = await createUser();
    joined = await createCommunity(author);
    notJoined = await createCommunity(await createUser());
  });

  after(() => {
    cloudinary.uploader.destroy = originalDestroy;
  });

  const edit = (post, body) => app.api('PUT', `/api/posts/${post._id}`, { user: author, body });

  test('an edit can clear the post body', async () => {
    const post = await createPost(author, joined);
    const response = await edit(post, { content: '' });
    assert.equal(response.status, 200);
    assert.equal(response.body.content, '');
  });

  test('a title over 300 characters is rejected with 400', async () => {
    const post = await createPost(author, joined);
    assert.equal((await edit(post, { title: 'x'.repeat(301) })).status, 400);
  });

  test('an empty title is rejected with 400', async () => {
    const post = await createPost(author, joined);
    assert.equal((await edit(post, { title: '   ' })).status, 400);
  });

  test('a user\'s posts are paged like the feed', async () => {
    const response = await app.api('GET', `/api/posts/user/${author.username}`);
    assert.equal(response.status, 200);
    assert.ok(Array.isArray(response.body.posts));
    assert.equal(response.body.page, 1);
  });

  test('the joined feed shows only posts from communities the user joined', async () => {
    const mine = await createPost(author, joined, 'Joined post');
    const theirs = await createPost(author, notJoined, 'Other post');
    const ids = (await app.api('GET', '/api/posts?feed=joined&page=1', { user: author })).body.posts.map((post) => post._id);
    assert.ok(ids.includes(mine._id.toString()));
    assert.ok(!ids.includes(theirs._id.toString()));
  });

  test('the joined feed requires login', async () => {
    assert.equal((await app.api('GET', '/api/posts?feed=joined')).status, 401);
  });

  test('every listed post carries its comment count', async () => {
    const post = await createPost(author, joined, 'Counted');
    await Comment.create([{ text: 'a', author: author._id, post: post._id }, { text: 'b', author: author._id, post: post._id }]);
    const listed = (await app.api('GET', `/api/posts/user/${author.username}`)).body.posts;
    assert.equal(listed.find((item) => item._id === post._id.toString()).commentCount, 2);
  });

  test('deleting a post deletes its uploaded media', async () => {
    const media = [{ type: 'video', url: 'https://example.test/v.mp4', publicId: 'posts/clip' }];
    const post = await createPost(author, joined, 'With media', { media });
    await app.api('DELETE', `/api/posts/${post._id}`, { user: author });
    assert.deepEqual(destroyed, [{ publicId: 'posts/clip', resource_type: 'video' }]);
  });
});
