const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [300, 'Titles can be at most 300 characters']
  },
  content: {
    type: String,
    default: '',
    maxlength: [40000, 'Posts can be at most 40000 characters']
  },
  community: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    required: true
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  media: [{
    type: {
      type: String,
      enum: ['image', 'video'],
      required: true
    },
    url: {
      type: String,
      required: true
    },
    publicId: String
  }],
  score: {
    type: Number,
    default: 0
  },
  upvotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  downvotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { timestamps: true });

postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ score: -1, createdAt: -1, _id: -1 });
postSchema.index({ community: 1, createdAt: -1, _id: -1 });
postSchema.index({ community: 1, score: -1, createdAt: -1, _id: -1 });
postSchema.index({ author: 1, createdAt: -1 });

function withVoter(field, voter) {
  return { $setUnion: [`$${field}`, voter] };
}

function withoutVoter(field, voter) {
  return { $setDifference: [`$${field}`, voter] };
}

function voteUpdate(userId, value) {
  const voter = [new mongoose.Types.ObjectId(userId)];
  return [
    {
      $set: {
        upvotes: value === 1 ? withVoter('upvotes', voter) : withoutVoter('upvotes', voter),
        downvotes: value === -1 ? withVoter('downvotes', voter) : withoutVoter('downvotes', voter)
      }
    },
    { $set: { score: { $subtract: [{ $size: '$upvotes' }, { $size: '$downvotes' }] } } }
  ];
}

postSchema.statics.castVote = function castVote(postId, userId, value) {
  return this.findByIdAndUpdate(postId, voteUpdate(userId, value), { updatePipeline: true, returnDocument: 'after' });
};

postSchema.methods.voteOf = function voteOf(userId) {
  const isIn = (voters) => voters.some((voter) => voter.toString() === userId);
  if (isIn(this.upvotes)) return 1;
  return isIn(this.downvotes) ? -1 : 0;
};

postSchema.methods.toViewerJSON = function toViewerJSON(userId) {
  const { upvotes, downvotes, ...post } = this.toObject();
  return { ...post, myVote: userId ? this.voteOf(userId) : 0 };
};

module.exports = mongoose.model('Post', postSchema);
