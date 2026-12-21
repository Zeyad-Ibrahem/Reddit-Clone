const http = require('node:http');
const path = require('node:path');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { before, after } = require('node:test');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
process.env.JWT_SECRET ||= 'test-secret';

const { createApp } = require('../app');
const User = require('../models/User');
const Community = require('../models/Community');
const Post = require('../models/Post');

const mongoUri = process.env.TEST_MONGO_URI || process.env.MONGO_URI;
const skipWithoutDatabase = mongoUri ? false : 'MONGO_URI is not set in reddit-clone-backend/.env';

function tokenFor(user) {
  return jwt.sign({ id: user._id.toString(), username: user.username }, process.env.JWT_SECRET);
}

function apiClient(baseUrl) {
  return async (method, url, { user, body } = {}) => {
    const headers = { 'Content-Type': 'application/json' };
    if (user) headers.Authorization = `Bearer ${tokenFor(user)}`;
    const response = await fetch(baseUrl + url, { method, headers, body: body && JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };
}

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}`;
}

function useTestDatabase() {
  before(async () => {
    await mongoose.connect(mongoUri, { dbName: `reddit_test_${randomUUID().slice(0, 8)}` });
    await mongoose.syncIndexes();
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
}

function useTestApp() {
  const context = {};
  useTestDatabase();
  before(async () => {
    context.server = http.createServer(createApp());
    context.baseUrl = await listen(context.server);
    context.api = apiClient(context.baseUrl);
  });
  after(() => context.server.close());
  return context;
}

function createUser(username = `user_${randomUUID().slice(0, 8)}`) {
  return User.create({ username, email: `${username}@example.test`, password: 'unused' });
}

function createCommunity(creator, name = `c_${randomUUID().slice(0, 8)}`) {
  return Community.create({ name, description: 'Test community', creator: creator._id, members: [creator._id] });
}

function createPost(author, community, title = 'Test post', extra = {}) {
  return Post.create({ title, content: 'Body', author: author._id, community: community._id, ...extra });
}

async function addMember(community, user) {
  await Community.updateOne({ _id: community._id }, { $addToSet: { members: user._id } });
}

module.exports = {
  skipWithoutDatabase,
  tokenFor,
  listen,
  useTestDatabase,
  useTestApp,
  createUser,
  createCommunity,
  createPost,
  addMember
};
