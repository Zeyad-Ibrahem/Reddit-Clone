const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const Community = require('../models/Community');
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const { postMediaUpload, uploadPostFile, removeLocalFiles, deleteMedia } = require('../services/uploads');
const { summarizePost } = require('../services/summarizer');

const router = express.Router();
const PAGE_SIZE = 10;
const MAX_MEDIA_FILES = 5;
const SORT_ORDERS = {
  new: { createdAt: -1, _id: -1 },
  top: { score: -1, createdAt: -1, _id: -1 }
};

async function commentCounts(posts) {
  const counts = await Comment.aggregate([
    { $match: { post: { $in: posts.map((post) => post._id) } } },
    { $group: { _id: '$post', count: { $sum: 1 } } }
  ]);
  return new Map(counts.map(({ _id, count }) => [_id.toString(), count]));
}

async function listPosts(req, res, filter = {}) {
  const page = Number(req.query.page || 1);
  if (!Number.isInteger(page) || page < 1) {
    return res.status(400).json({ message: 'Page must be a positive integer' });
  }
  const sort = req.query.sort || 'new';
  if (!SORT_ORDERS[sort]) {
    return res.status(400).json({ message: 'Sort must be new or top' });
  }

  const [total, posts] = await Promise.all([
    Post.countDocuments(filter),
    Post.find(filter)
      .sort(SORT_ORDERS[sort])
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate('author', 'username avatar')
      .populate('community', 'name creator')
  ]);
  const counts = await commentCounts(posts);

  res.json({
    posts: posts.map((post) => ({ ...post.toViewerJSON(req.user?.id), commentCount: counts.get(post.id) ?? 0 })),
    page,
    totalPages: Math.ceil(total / PAGE_SIZE),
    total
  });
}

async function canRemove(post, userId) {
  return post.author.toString() === userId || Community.isModerator(post.community, userId);
}

router.post('/', auth, postMediaUpload.array('media', MAX_MEDIA_FILES), async (req, res) => {
  const files = req.files || [];
  const uploaded = [];
  try {
    const { title, content, communityId } = req.body;
    if (!(await Community.exists({ _id: communityId }))) {
      return res.status(404).json({ message: 'Community not found' });
    }
    if (!(await Community.isMember(communityId, req.user.id))) {
      return res.status(403).json({ message: 'Join this community to post' });
    }

    const post = new Post({ title, content, community: communityId, author: req.user.id });
    await post.validate();
    for (const file of files) uploaded.push(await uploadPostFile(file));
    post.media = uploaded;
    await post.save();
    res.status(201).json(post.toViewerJSON(req.user.id));
  } catch (error) {
    await deleteMedia(uploaded);
    throw error;
  } finally {
    await removeLocalFiles(files);
  }
});

router.get('/', optionalAuth, async (req, res) => {
  if (req.query.feed !== 'joined') return listPosts(req, res);
  if (!req.user) return res.status(401).json({ message: 'Log in to see your communities' });
  return listPosts(req, res, { community: { $in: await Community.joinedBy(req.user.id) } });
});

router.get('/community/:communityId', optionalAuth, (req, res) => {
  if (!mongoose.isValidObjectId(req.params.communityId)) {
    return res.status(400).json({ message: 'Invalid community ID' });
  }
  return listPosts(req, res, { community: new mongoose.Types.ObjectId(req.params.communityId) });
});

router.get('/user/:username', optionalAuth, async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select('_id');
  if (!user) return res.status(404).json({ message: 'User not found' });
  return listPosts(req, res, { author: user._id });
});

router.get('/:id', optionalAuth, async (req, res) => {
  const post = await Post.findById(req.params.id)
    .populate('author', 'username avatar')
    .populate({ path: 'community', populate: { path: 'members', select: '_id' } });

  if (!post) return res.status(404).json({ message: 'Post not found' });
  res.json(post.toViewerJSON(req.user?.id));
});

router.post('/:id/vote', auth, async (req, res) => {
  const { value } = req.body;
  if (![1, -1, 0].includes(value)) {
    return res.status(400).json({ message: 'Vote must be 1, -1, or 0' });
  }

  const post = await Post.castVote(req.params.id, req.user.id, value);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  res.json({ _id: post._id, score: post.score, myVote: value });
});

router.get('/:id/summarize', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  res.json({ originalId: post._id, summary: await summarizePost(post) });
});

router.put('/:id', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (post.author.toString() !== req.user.id) {
    return res.status(403).json({ message: 'Only the author can edit this post' });
  }

  post.title = req.body.title ?? post.title;
  post.content = req.body.content ?? post.content;
  await post.save();
  res.json(post.toViewerJSON(req.user.id));
});

router.delete('/:id', auth, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (!(await canRemove(post, req.user.id))) {
    return res.status(403).json({ message: 'Not allowed to remove this post' });
  }

  await Promise.all([post.deleteOne(), Comment.deleteMany({ post: post._id })]);
  await deleteMedia(post.media);
  res.json({ message: 'Post deleted' });
});

module.exports = router;
