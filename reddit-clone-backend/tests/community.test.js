const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Community = require('../models/Community');
const { skipWithoutDatabase, useTestApp, createUser, createCommunity } = require('./helpers');

describe('communities', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();

  test('creating a community makes the creator its first member', async () => {
    const creator = await createUser();
    const response = await app.api('POST', '/api/communities', {
      user: creator,
      body: { name: 'web_dev', description: 'Web development' }
    });
    assert.equal(response.status, 201);
    assert.deepEqual(response.body.members, [creator._id.toString()]);
  });

  test('a duplicate community name is rejected with 409', async () => {
    const creator = await createUser();
    await createCommunity(creator, 'taken_name');
    const response = await app.api('POST', '/api/communities', {
      user: creator,
      body: { name: 'taken_name', description: 'Again' }
    });
    assert.equal(response.status, 409);
  });

  test('a community name with spaces is rejected with 400', async () => {
    const response = await app.api('POST', '/api/communities', {
      user: await createUser(),
      body: { name: 'bad name', description: 'Spaces' }
    });
    assert.equal(response.status, 400);
  });

  test('concurrent joins add the member exactly once', async () => {
    const community = await createCommunity(await createUser());
    const member = await createUser();
    const responses = await Promise.all(
      Array.from({ length: 10 }, () => app.api('POST', `/api/communities/${community._id}/join`, { user: member }))
    );
    assert.ok(responses.every((response) => response.status === 200 && response.body.isMember));
    const saved = await Community.findById(community._id);
    assert.equal(saved.members.filter((id) => id.equals(member._id)).length, 1);
  });

  test('leaving removes the member', async () => {
    const community = await createCommunity(await createUser());
    const member = await createUser();
    await app.api('POST', `/api/communities/${community._id}/join`, { user: member });
    const response = await app.api('POST', `/api/communities/${community._id}/leave`, { user: member });
    assert.equal(response.status, 200);
    assert.equal(response.body.isMember, false);
    const saved = await Community.findById(community._id);
    assert.ok(!saved.members.some((id) => id.equals(member._id)));
  });

  test('the creator cannot leave their own community', async () => {
    const creator = await createUser();
    const community = await createCommunity(creator);
    const response = await app.api('POST', `/api/communities/${community._id}/leave`, { user: creator });
    assert.equal(response.status, 403);
    const saved = await Community.findById(community._id);
    assert.ok(saved.members.some((id) => id.equals(creator._id)));
  });

  test('joining an unknown community returns 404', async () => {
    const response = await app.api('POST', `/api/communities/${new mongoose.Types.ObjectId()}/join`, {
      user: await createUser()
    });
    assert.equal(response.status, 404);
  });

  test('a malformed community id returns 400', async () => {
    const response = await app.api('GET', '/api/communities/not-an-id');
    assert.equal(response.status, 400);
  });
});
