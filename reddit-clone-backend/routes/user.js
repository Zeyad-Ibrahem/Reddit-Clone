const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { avatarUpload, uploadAvatarFile, removeLocalFiles, deleteMedia } = require('../services/uploads');
const { signToken } = require('../utils/tokens');

const router = express.Router();
const EDITABLE_FIELDS = ['username', 'email', 'bio'];

router.get('/profile', auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user.toAccountJSON());
});

router.get('/:username', async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select('-email');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
});

router.put('/profile', auth, avatarUpload.single('avatar'), async (req, res) => {
  let uploaded;
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    for (const field of EDITABLE_FIELDS) {
      if (req.body[field] !== undefined) user[field] = req.body[field];
    }
    await user.validate();
    if (req.file) {
      uploaded = await uploadAvatarFile(req.file);
      user.avatar = uploaded.url;
    }

    await user.save();
    res.json({ user: user.toAccountJSON(), token: signToken(user) });
  } catch (error) {
    if (uploaded) await deleteMedia([uploaded]);
    throw error;
  } finally {
    await removeLocalFiles(req.file ? [req.file] : []);
  }
});

module.exports = router;
