const { describe, test, before } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { skipWithoutDatabase, useTestApp, createUser } = require('./helpers');

describe('profiles', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  let owner;
  let other;

  before(async () => {
    owner = await createUser();
    other = await createUser();
  });

  const update = (user, body) => app.api('PUT', '/api/users/profile', { user, body });

  test('a user can edit their bio', async () => {
    const response = await update(owner, { bio: 'Hello there' });
    assert.equal(response.status, 200);
    assert.equal(response.body.user.bio, 'Hello there');
  });

  test('taking another user\'s username returns 409', async () => {
    assert.equal((await update(owner, { username: other.username })).status, 409);
  });

  test('changing the username returns a token with the new name', async () => {
    const response = await update(other, { username: `${other.username}x` });
    assert.equal(jwt.verify(response.body.token, process.env.JWT_SECRET).username, `${other.username}x`);
  });

  test('a public profile hides the email and password', async () => {
    const response = await app.api('GET', `/api/users/${owner.username}`);
    assert.equal(response.status, 200);
    assert.equal(response.body.email, undefined);
    assert.equal(response.body.password, undefined);
  });

  test('an unknown username returns 404', async () => {
    assert.equal((await app.api('GET', '/api/users/nobody_here')).status, 404);
  });
});
