const { GoogleGenerativeAI } = require('@google/generative-ai');

const MODEL_NAME = 'gemini-3.5-flash-lite';

function summaryPrompt(post) {
  return [
    'Write a short, neutral summary of this Reddit post in two or three sentences.',
    `Title: ${post.title}`,
    `Content: ${post.content}`
  ].join('\n');
}

function unavailable() {
  return Object.assign(new Error('The AI summary is unavailable right now'), { status: 502, expose: true });
}

async function summarizePost(post) {
  try {
    const model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({ model: MODEL_NAME });
    const result = await model.generateContent(summaryPrompt(post));
    return result.response.text();
  } catch {
    throw unavailable();
  }
}

module.exports = { summarizePost };
