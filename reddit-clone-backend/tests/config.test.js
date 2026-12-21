const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assertRequiredEnv } = require('../config/env');

test('startup fails and names every missing setting', () => {
  assert.throws(() => assertRequiredEnv({ MONGO_URI: 'set' }), /JWT_SECRET/);
  assert.throws(() => assertRequiredEnv({}), /MONGO_URI, JWT_SECRET/);
});

test('startup passes when every setting is present', () => {
  assert.doesNotThrow(() => assertRequiredEnv({ MONGO_URI: 'set', JWT_SECRET: 'set' }));
});
