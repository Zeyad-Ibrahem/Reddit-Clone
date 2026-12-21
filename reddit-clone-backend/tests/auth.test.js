const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { skipWithoutDatabase, useTestApp } = require('./helpers');

describe('authentication', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  let counter = 0;

  function newAccount(overrides = {}) {
    counter += 1;
    return { username: `person${counter}`, email: `person${counter}@example.test`, password: 'longenough', ...overrides };
  }

  const register = (body) => app.api('POST', '/api/auth/register', { body });
  const login = (body) => app.api('POST', '/api/auth/login', { body });

  test('a new user can register and then log in', async () => {
    const account = newAccount();
    assert.equal((await register(account)).status, 201);

    const response = await login({ email: account.email, password: account.password });
    assert.equal(response.status, 200);
    assert.equal(response.body.user.username, account.username);
    assert.equal(jwt.verify(response.body.token, process.env.JWT_SECRET).username, account.username);
  });

  test('the username is stored trimmed', async () => {
    const account = newAccount();
    await register({ ...account, username: `  ${account.username}  ` });
    assert.ok(await User.exists({ username: account.username }));
  });

  test('an invalid email is rejected with 400', async () => {
    assert.equal((await register(newAccount({ email: 'not-an-email' }))).status, 400);
  });

  test('a password shorter than 8 characters is rejected with 400', async () => {
    assert.equal((await register(newAccount({ password: 'short' }))).status, 400);
  });

  test('a username with spaces or symbols is rejected with 400', async () => {
    assert.equal((await register(newAccount({ username: 'bad name!' }))).status, 400);
  });

  test('the username "profile" is reserved because it is an API route', async () => {
    const response = await register(newAccount({ username: 'Profile' }));
    assert.equal(response.status, 400);
    assert.equal(response.body.message, 'That username is reserved');
  });

  test('a taken email returns 409', async () => {
    const account = newAccount();
    await register(account);
    assert.equal((await register(newAccount({ email: account.email }))).status, 409);
  });

  test('a wrong password returns 401 and never reveals which part was wrong', async () => {
    const account = newAccount();
    await register(account);
    const response = await login({ email: account.email, password: 'wrongpassword' });
    assert.equal(response.status, 401);
    assert.equal(response.body.message, 'Invalid email or password');
  });

  test('the password hash is never returned', async () => {
    const account = newAccount();
    await register(account);
    const response = await login({ email: account.email, password: account.password });
    assert.equal(response.body.user.password, undefined);
  });

  test('the open seed route no longer exists', async () => {
    const response = await app.api('POST', '/api/auth/seed', { body: { users: [newAccount()] } });
    assert.equal(response.status, 404);
  });
});
