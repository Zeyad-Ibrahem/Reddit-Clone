import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMemberOf, sameId } from './membership.js';

test('ids match whether they are plain strings or populated objects', () => {
  assert.equal(sameId('a1', { _id: 'a1' }), true);
  assert.equal(sameId({ _id: 'a1' }, 'b2'), false);
  assert.equal(sameId(null, 'a1'), false);
});

test('membership checks the user against every member', () => {
  assert.equal(isMemberOf(['a1', 'b2'], { _id: 'b2' }), true);
  assert.equal(isMemberOf(['a1'], null), false);
  assert.equal(isMemberOf(undefined, { _id: 'a1' }), false);
});
