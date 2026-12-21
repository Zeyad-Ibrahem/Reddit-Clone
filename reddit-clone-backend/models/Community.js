const mongoose = require('mongoose');

const communitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: [/^\w{3,21}$/, 'Community names must be 3-21 letters, numbers or underscores']
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { timestamps: true });

communitySchema.index({ members: 1 });

communitySchema.statics.joinedBy = function joinedBy(userId) {
  return this.find({ members: userId }).distinct('_id');
};

communitySchema.statics.isModerator = async function isModerator(communityId, userId) {
  return Boolean(await this.exists({ _id: communityId, creator: userId }));
};

communitySchema.statics.isMember = async function isMember(communityId, userId) {
  return Boolean(await this.exists({ _id: communityId, members: userId }));
};

module.exports = mongoose.model('Community', communitySchema);
