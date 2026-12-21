const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

function allowedOrigins() {
  const deployed = process.env.FRONTEND_URL?.replace(/\/$/, '');
  return ['http://localhost:5173', deployed].filter(Boolean);
}

function createApp() {
  const app = express();

  app.use(cors({ origin: allowedOrigins(), credentials: true }));
  app.use(express.json());

  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/communities', require('./routes/community'));
  app.use('/api/users', require('./routes/user'));
  app.use('/api/posts', require('./routes/post'));
  app.use('/api/comments', require('./routes/comment'));
  app.use('/api/news', require('./routes/news'));
  app.use('/api/search', require('./routes/search'));
  app.use('/api/chat', require('./routes/chat'));

  app.get('/', (req, res) => res.send('Reddit Clone API is running!'));
  app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
  app.use(errorHandler);

  return app;
}

module.exports = { createApp, allowedOrigins };
