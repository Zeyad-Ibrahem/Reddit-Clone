const express = require('express');
const Community = require('../models/Community');
const auth = require('../middleware/auth');

const router = express.Router();

function membershipResponse(community, userId) {
  return {
    community: { _id: community._id, name: community.name, members: community.members },
    isMember: community.members.some((memberId) => memberId.toString() === userId)
  };
}

router.post('/', auth, async (req, res) => {
  const { name, description } = req.body;
  const community = await Community.create({
    name,
    description,
    creator: req.user.id,
    members: [req.user.id]
  });
  res.status(201).json(community);
});

router.get('/', async (req, res) => {
  res.json(await Community.find().populate('creator', 'username'));
});

router.get('/:id', async (req, res) => {
  const community = await Community.findById(req.params.id).populate('creator', 'username');
  if (!community) return res.status(404).json({ message: 'Community not found' });
  res.json(community);
});

router.post('/:id/join', auth, async (req, res) => {
  const community = await Community.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { members: req.user.id } },
    { returnDocument: 'after' }
  );
  if (!community) return res.status(404).json({ message: 'Community not found' });
  res.json(membershipResponse(community, req.user.id));
});

router.post('/:id/leave', auth, async (req, res) => {
  const community = await Community.findOneAndUpdate(
    { _id: req.params.id, creator: { $ne: req.user.id } },
    { $pull: { members: req.user.id } },
    { returnDocument: 'after' }
  );
  if (community) return res.json(membershipResponse(community, req.user.id));
  if (!(await Community.exists({ _id: req.params.id }))) {
    return res.status(404).json({ message: 'Community not found' });
  }
  res.status(403).json({ message: 'The moderator cannot leave their own community' });
});

module.exports = router;
