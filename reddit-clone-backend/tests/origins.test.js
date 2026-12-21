const { describe, test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { allowedOrigins } = require('../app');

describe('allowed origins', () => {
  const original = process.env.FRONTEND_URL;

  afterEach(() => {
    if (original === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = original;
  });

  test('the local dev server is always allowed', () => {
    delete process.env.FRONTEND_URL;
    assert.deepEqual(allowedOrigins(), ['http://localhost:5173']);
  });

  test('the deployed frontend is allowed', () => {
    process.env.FRONTEND_URL = 'https://reddit-clone.example.app';
    assert.ok(allowedOrigins().includes('https://reddit-clone.example.app'));
  });

  test('a trailing slash on the deployed frontend url is ignored', () => {
    process.env.FRONTEND_URL = 'https://reddit-clone.example.app/';
    assert.ok(allowedOrigins().includes('https://reddit-clone.example.app'));
  });
});
