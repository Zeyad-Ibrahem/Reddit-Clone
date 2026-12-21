require('dotenv').config({ quiet: true });
const http = require('http');
const mongoose = require('mongoose');
const { createApp } = require('./app');
const { attachSocketServer } = require('./sockets');
const { assertRequiredEnv } = require('./config/env');

const PORT = process.env.PORT || 5000;

async function start() {
  assertRequiredEnv(process.env);
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const server = http.createServer(createApp());
  attachSocketServer(server);
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
