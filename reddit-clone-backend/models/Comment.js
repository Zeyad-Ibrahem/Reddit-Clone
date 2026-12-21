const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, 'Comment cannot be empty'],
    trim: true,
    maxlength: [10000, 'Comments are limited to 10000 characters']
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: true
  },
  parentComment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null
  },
  deleted: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

commentSchema.index({ post: 1, createdAt: 1 });
commentSchema.index({ parentComment: 1 });

commentSchema.statics.threadIds = async function threadIds(rootId) {
  const ids = [rootId];
  let parents = [rootId];
  while (parents.length > 0) {
    parents = await this.find({ parentComment: { $in: parents } }).distinct('_id');
    ids.push(...parents);
  }
  return ids;
};

commentSchema.methods.removeByAuthor = async function removeByAuthor() {
  if (!(await this.constructor.exists({ parentComment: this._id }))) return this.deleteOne();
  this.deleted = true;
  this.text = '[deleted]';
  return this.save();
};

commentSchema.methods.toPublicJSON = function toPublicJSON() {
  const comment = this.toObject();
  return this.deleted ? { ...comment, author: null } : comment;
};

module.exports = mongoose.model('Comment', commentSchema);
