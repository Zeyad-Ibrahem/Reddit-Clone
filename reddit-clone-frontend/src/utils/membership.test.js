import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMemberOf, memberLabel, sameId } from './membership.js';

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

test('member labels use the singular for one member and group thousands', () => {
  assert.equal(memberLabel(['a1']), '1 member');
  assert.equal(memberLabel(Array(1500).fill('a1')), '1,500 members');
  assert.equal(memberLabel(undefined), '0 members');
});
