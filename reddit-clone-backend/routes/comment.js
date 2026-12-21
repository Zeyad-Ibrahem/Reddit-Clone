const express = require('express');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Community = require('../models/Community');
const auth = require('../middleware/auth');

const router = express.Router();

async function findCommentPost(comment) {
  return Post.findById(comment.post).select('community');
}

router.post('/post/:postId', auth, async (req, res) => {
  const { text, parentCommentId } = req.body;
  const post = await Post.findById(req.params.postId).select('community');
  if (!post) return res.status(404).json({ message: 'Post not found' });

  if (!(await Community.isMember(post.community, req.user.id))) {
    return res.status(403).json({ message: 'Join this community to comment' });
  }

  if (parentCommentId && !(await Comment.exists({ _id: parentCommentId, post: post._id }))) {
    return res.status(404).json({ message: 'Parent comment not found on this post' });
  }

  const comment = await Comment.create({
    text,
    author: req.user.id,
    post: post._id,
    parentComment: parentCommentId || null
  });
  res.status(201).json(comment);
});

router.get('/post/:postId', async (req, res) => {
  const comments = await Comment.find({ post: req.params.postId })
    .populate('author', 'username avatar')
    .sort({ createdAt: 1 });
  res.json(comments.map((comment) => comment.toPublicJSON()));
});

router.put('/:id', auth, async (req, res) => {
  const comment = await Comment.findOne({ _id: req.params.id, deleted: { $ne: true } });
  if (!comment) return res.status(404).json({ message: 'Comment not found' });
  if (comment.author.toString() !== req.user.id) {
    return res.status(403).json({ message: 'Only the author can edit this comment' });
  }

  comment.text = req.body.text;
  await comment.save();
  res.json(comment);
});

router.delete('/:id', auth, async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });

  const isAuthor = !comment.deleted && comment.author.toString() === req.user.id;
  if (isAuthor) {
    await comment.removeByAuthor();
    return res.json({ message: 'Comment deleted' });
  }

  const post = await findCommentPost(comment);
  if (!post || !(await Community.isModerator(post.community, req.user.id))) {
    return res.status(403).json({ message: 'Not allowed to remove this comment' });
  }

  await Comment.deleteMany({ _id: { $in: await Comment.threadIds(comment._id) } });
  res.json({ message: 'Comment and replies removed' });
});

module.exports = router;
