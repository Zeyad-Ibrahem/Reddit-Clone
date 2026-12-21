const express = require('express');
const { isValidObjectId } = require('mongoose');
const Message = require('../models/Message');
const auth = require('../middleware/auth');

const router = express.Router();
const HISTORY_LIMIT = 200;

router.get('/:otherUserId', auth, async (req, res) => {
  const { otherUserId } = req.params;
  if (!isValidObjectId(otherUserId)) return res.status(400).json({ message: 'Invalid user id' });

  const latestFirst = await Message.find({
    $or: [
      { sender: req.user.id, receiver: otherUserId },
      { sender: otherUserId, receiver: req.user.id }
    ]
  }).sort({ createdAt: -1, _id: -1 }).limit(HISTORY_LIMIT);

  res.json(latestFirst.reverse());
});

module.exports = router;
