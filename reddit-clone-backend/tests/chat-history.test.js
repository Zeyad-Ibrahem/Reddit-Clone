const { describe, test, before } = require('node:test');
const assert = require('node:assert/strict');
const Message = require('../models/Message');
const { skipWithoutDatabase, useTestApp, createUser } = require('./helpers');

describe('chat history', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  const people = {};

  before(async () => {
    people.alice = await createUser();
    people.bob = await createUser();
    people.carol = await createUser();
    await Message.create([
      { sender: people.alice._id, receiver: people.bob._id, text: 'first' },
      { sender: people.bob._id, receiver: people.alice._id, text: 'second' },
      { sender: people.alice._id, receiver: people.carol._id, text: 'elsewhere' }
    ]);
  });

  test('history requires authentication', async () => {
    const response = await app.api('GET', `/api/chat/${people.bob._id}`);
    assert.equal(response.status, 401);
  });

  test('history returns only the conversation between the two users, oldest first', async () => {
    const response = await app.api('GET', `/api/chat/${people.bob._id}`, { user: people.alice });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.map((message) => message.text), ['first', 'second']);
  });

  test('history with a malformed user id returns 400', async () => {
    const response = await app.api('GET', '/api/chat/not-an-id', { user: people.alice });
    assert.equal(response.status, 400);
  });
});
