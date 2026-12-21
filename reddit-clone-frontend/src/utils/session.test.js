import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isExpiredSession } from './session.js';

function failure(status, headers = {}) {
  return { response: { status }, config: { headers } };
}

test('a 401 on a request that sent a token means the session expired', () => {
  assert.equal(isExpiredSession(failure(401, { Authorization: 'Bearer old' })), true);
});

test('a 401 without a token is a normal failed login', () => {
  assert.equal(isExpiredSession(failure(401)), false);
});

test('other errors keep the session', () => {
  assert.equal(isExpiredSession(failure(403, { Authorization: 'Bearer ok' })), false);
  assert.equal(isExpiredSession({ message: 'Network Error' }), false);
});
