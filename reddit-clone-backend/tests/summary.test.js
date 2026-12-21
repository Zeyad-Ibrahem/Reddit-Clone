const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { skipWithoutDatabase, useTestApp, createUser, createCommunity, createPost } = require('./helpers');

describe('AI summary', { skip: skipWithoutDatabase }, () => {
  const app = useTestApp();
  const originalGetModel = GoogleGenerativeAI.prototype.getGenerativeModel;
  let post;
  let reader;

  before(async () => {
    GoogleGenerativeAI.prototype.getGenerativeModel = () => ({
      generateContent: async (prompt) => ({ response: { text: () => `Summary of: ${prompt.includes('Summarize me')}` } })
    });
    const author = await createUser();
    reader = await createUser();
    post = await createPost(author, await createCommunity(author), 'Summarize me');
  });

  after(() => {
    GoogleGenerativeAI.prototype.getGenerativeModel = originalGetModel;
  });

  test('summaries require authentication', async () => {
    const response = await app.api('GET', `/api/posts/${post._id}/summarize`);
    assert.equal(response.status, 401);
  });

  test('a logged-in user receives the model summary of the post', async () => {
    const response = await app.api('GET', `/api/posts/${post._id}/summarize`, { user: reader });
    assert.equal(response.status, 200);
    assert.equal(response.body.originalId, post._id.toString());
    assert.equal(response.body.summary, 'Summary of: true');
  });

  test('a failing AI service returns 502 with a readable message', async () => {
    GoogleGenerativeAI.prototype.getGenerativeModel = () => ({
      generateContent: async () => { throw new Error('quota exceeded'); }
    });
    const response = await app.api('GET', `/api/posts/${post._id}/summarize`, { user: reader });
    assert.equal(response.status, 502);
    assert.equal(response.body.message, 'The AI summary is unavailable right now');
  });
});
