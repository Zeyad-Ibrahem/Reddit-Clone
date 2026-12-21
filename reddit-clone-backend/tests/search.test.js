const { describe, test, before } = require('node:test');
const assert = require('node:assert/strict');
const { skipWithoutDatabase, useTestApp, createUser, createCommunity } = require('./helpers');

describe('search', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();

  before(async () => {
    const user = await createUser('SearchableSam');
    await createCommunity(user, 'searchable_things');
  });

  const search = (q) => app.api('GET', `/api/search?q=${encodeURIComponent(q)}`);

  test('matches users and communities by partial name, ignoring case', async () => {
    const response = await search('searchable');
    assert.deepEqual(response.body.users.map((user) => user.username), ['SearchableSam']);
    assert.deepEqual(response.body.communities.map((community) => community.name), ['searchable_things']);
  });

  test('regex characters are treated as plain text', async () => {
    const response = await search('(');
    assert.equal(response.status, 200);
    assert.equal((await search('.*')).body.users.length, 0);
  });

  test('an empty query returns no results', async () => {
    assert.deepEqual((await search('')).body, { users: [], communities: [] });
  });
});
