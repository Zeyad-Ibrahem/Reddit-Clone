const jwt = require('jsonwebtoken');
const { isValidObjectId } = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');

function authenticate(socket, next) {
  try {
    const { id } = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
    socket.data.userId = id;
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
}

function validate(senderId, { receiverId, text }) {
  if (typeof text !== 'string' || !text.trim()) return 'Message cannot be empty';
  if (text.trim().length > Message.MAX_LENGTH) return `Messages are limited to ${Message.MAX_LENGTH} characters`;
  if (!isValidObjectId(receiverId)) return 'Unknown recipient';
  if (receiverId === senderId) return 'You cannot message yourself';
  return null;
}

async function deliver(io, senderId, { receiverId, text }) {
  const [message, sender] = await Promise.all([
    Message.create({ sender: senderId, receiver: receiverId, text }),
    User.findById(senderId).select('username')
  ]);
  io.to(senderId).to(receiverId).emit('receive_message', message);
  io.to(receiverId).emit('new_message_notification', {
    senderId,
    senderUsername: sender.username,
    text: message.text
  });
}

async function handleSend(io, senderId, payload = {}) {
  const problem = validate(senderId, payload);
  if (problem) return { error: problem };
  if (!(await User.exists({ _id: payload.receiverId }))) return { error: 'Unknown recipient' };

  await deliver(io, senderId, payload);
  return { ok: true };
}

function registerChat(io) {
  io.use(authenticate);
  io.on('connection', (socket) => {
    socket.join(socket.data.userId);
    socket.on('send_message', async (payload, acknowledge = () => {}) => {
      try {
        acknowledge(await handleSend(io, socket.data.userId, payload));
      } catch (error) {
        console.error('Chat message failed:', error);
        acknowledge({ error: 'Message failed' });
      }
    });
  });
}

module.exports = { registerChat };
