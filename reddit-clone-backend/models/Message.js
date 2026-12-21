const mongoose = require('mongoose');

const MAX_LENGTH = 2000;

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true, maxlength: MAX_LENGTH }
}, { timestamps: true });

messageSchema.index({ sender: 1, receiver: 1, createdAt: 1 });

const Message = mongoose.model('Message', messageSchema);
Message.MAX_LENGTH = MAX_LENGTH;

module.exports = Message;
