const http = require('node:http');
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const multer = require('multer');
const { createApp } = require('../app');
const { listen } = require('./helpers');
const errorHandler = require('../middleware/errorHandler');
const { postMediaUpload, avatarUpload } = require('../services/uploads');

describe('error responses', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(createApp());
    baseUrl = await listen(server);
  });

  after(() => server.close());

  test('a malformed JSON body returns 400 with a message', async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json'
    });
    assert.equal(response.status, 400);
    assert.ok((await response.json()).message);
  });
});

describe('upload errors', () => {
  function respond(error) {
    const res = {
      headersSent: false,
      status(code) { this.statusCode = code; return this; },
      json(body) { this.body = body; return this; }
    };
    errorHandler(error, {}, res, () => {});
    return res;
  }

  test('a file over the size limit returns 400', () => {
    const res = respond(new multer.MulterError('LIMIT_FILE_SIZE', 'media'));
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'That file is too large');
  });

  test('too many files returns 400', () => {
    const res = respond(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'media'));
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'Too many files, or a file sent in the wrong field');
  });

  test('a file Cloudinary rejects returns 400 with its reason', () => {
    const res = respond({ http_code: 400, message: 'Image file format gif not allowed' });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'Image file format gif not allowed');
  });

  test('a Cloudinary key or timeout problem stays a server error', () => {
    const original = console.error;
    console.error = () => {};
    try {
      assert.equal(respond({ http_code: 401, message: 'Invalid api_key' }).statusCode, 500);
      assert.equal(respond({ http_code: 499, message: 'Request Timeout' }).statusCode, 500);
    } finally {
      console.error = original;
    }
  });

  test('post files stop at 50 MB and avatars at 5 MB', () => {
    assert.equal(postMediaUpload.limits.fileSize, 50 * 1024 * 1024);
    assert.equal(avatarUpload.limits.fileSize, 5 * 1024 * 1024);
  });
});
