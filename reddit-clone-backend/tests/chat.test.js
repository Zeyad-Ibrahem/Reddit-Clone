const http = require('node:http');
const { describe, test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { io: connect } = require('socket.io-client');
const { createApp } = require('../app');
const { attachSocketServer } = require('../sockets');
const Message = require('../models/Message');
const { skipWithoutDatabase, useTestDatabase, listen, tokenFor, createUser } = require('./helpers');

describe('chat sockets', { skip: skipWithoutDatabase }, () => {
  let server;
  let baseUrl;
  let alice;
  let bob;
  let mallory;
  const openSockets = [];

  useTestDatabase();

  before(async () => {
    server = http.createServer(createApp());
    attachSocketServer(server);
    baseUrl = await listen(server);
    [alice, bob, mallory] = await Promise.all([createUser(), createUser(), createUser()]);
  });

  afterEach(() => {
    openSockets.splice(0).forEach((socket) => socket.disconnect());
  });

  after(() => server.close());

  function open(token) {
    const socket = connect(baseUrl, { auth: { token }, reconnection: false, forceNew: true });
    openSockets.push(socket);
    return socket;
  }

  async function openAs(user) {
    const socket = open(tokenFor(user));
    await new Promise((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
    return socket;
  }

  function nextEvent(socket, name) {
    return new Promise((resolve) => socket.once(name, resolve));
  }

  function send(socket, payload) {
    return new Promise((resolve) => socket.emit('send_message', payload, resolve));
  }

  test('a connection without a token is rejected', async () => {
    const socket = open(undefined);
    const error = await new Promise((resolve) => socket.once('connect_error', resolve));
    assert.equal(error.message, 'Unauthorized');
  });

  test('a connection with a forged token is rejected', async () => {
    const socket = open('not-a-real-token');
    const error = await new Promise((resolve) => socket.once('connect_error', resolve));
    assert.equal(error.message, 'Unauthorized');
  });

  test('both users receive a saved message', async () => {
    const aliceSocket = await openAs(alice);
    const bobSocket = await openAs(bob);
    const toAlice = nextEvent(aliceSocket, 'receive_message');
    const toBob = nextEvent(bobSocket, 'receive_message');

    const result = await send(aliceSocket, { receiverId: bob._id.toString(), text: 'Hi Bob' });

    assert.equal(result.ok, true);
    assert.equal((await toAlice).text, 'Hi Bob');
    assert.equal((await toBob).text, 'Hi Bob');
    assert.equal(await Message.countDocuments({ text: 'Hi Bob' }), 1);
  });

  test('the sender is always the authenticated user, never a spoofed id', async () => {
    const mallorySocket = await openAs(mallory);
    const result = await send(mallorySocket, {
      senderId: alice._id.toString(),
      receiverId: bob._id.toString(),
      text: 'I am Alice'
    });
    assert.equal(result.ok, true);
    const saved = await Message.findOne({ text: 'I am Alice' });
    assert.equal(saved.sender.toString(), mallory._id.toString());
  });

  test('a third user does not receive a private conversation', async () => {
    const aliceSocket = await openAs(alice);
    const malloryListener = await openAs(mallory);
    let malloryReceived = false;
    malloryListener.on('receive_message', () => { malloryReceived = true; });
    const deliveredToAlice = nextEvent(aliceSocket, 'receive_message');

    await send(aliceSocket, { receiverId: bob._id.toString(), text: 'Private' });
    await deliveredToAlice;
    await new Promise((resolve) => setTimeout(resolve, 100));

    assert.equal(malloryReceived, false);
  });

  test('the receiver gets a notification with the sender name', async () => {
    const aliceSocket = await openAs(alice);
    const bobSocket = await openAs(bob);
    const notification = nextEvent(bobSocket, 'new_message_notification');
    await send(aliceSocket, { receiverId: bob._id.toString(), text: 'Ping' });
    assert.equal((await notification).senderUsername, alice.username);
  });

  test('an empty message is rejected', async () => {
    const aliceSocket = await openAs(alice);
    const result = await send(aliceSocket, { receiverId: bob._id.toString(), text: '   ' });
    assert.ok(result.error);
  });

  test('a message over 2000 characters is rejected', async () => {
    const aliceSocket = await openAs(alice);
    const result = await send(aliceSocket, { receiverId: bob._id.toString(), text: 'a'.repeat(2001) });
    assert.ok(result.error);
  });

  test('a message to an unknown user is rejected', async () => {
    const aliceSocket = await openAs(alice);
    const result = await send(aliceSocket, { receiverId: '64b000000000000000000000', text: 'Hello?' });
    assert.ok(result.error);
  });

  test('a message to yourself is rejected', async () => {
    const aliceSocket = await openAs(alice);
    const result = await send(aliceSocket, { receiverId: alice._id.toString(), text: 'Note to self' });
    assert.ok(result.error);
  });
});
