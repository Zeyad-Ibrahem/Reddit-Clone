const jwt = require('jsonwebtoken');

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), username: user.username }, process.env.JWT_SECRET, { expiresIn: '1d' });
}

module.exports = { signToken };
