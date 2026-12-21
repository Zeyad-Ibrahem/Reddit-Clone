const { Server } = require('socket.io');
const { allowedOrigins } = require('../app');
const { registerChat } = require('./chat');

function attachSocketServer(httpServer) {
  const io = new Server(httpServer, { cors: { origin: allowedOrigins() } });
  registerChat(io);
  return io;
}

module.exports = { attachSocketServer };
