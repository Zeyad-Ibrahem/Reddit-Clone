import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeAgo } from './time.js';

const now = Date.parse('2026-12-21T12:00:00Z');
const before = (seconds) => new Date(now - seconds * 1000).toISOString();

test('under a minute reads as just now', () => {
  assert.equal(timeAgo(before(30), now), 'just now');
});

test('uses the largest whole unit, the way Reddit does', () => {
  assert.equal(timeAgo(before(5 * 60), now), '5m ago');
  assert.equal(timeAgo(before(3 * 3600), now), '3h ago');
  assert.equal(timeAgo(before(2 * 86400), now), '2d ago');
  assert.equal(timeAgo(before(40 * 86400), now), '1mo ago');
  assert.equal(timeAgo(before(800 * 86400), now), '2y ago');
});
