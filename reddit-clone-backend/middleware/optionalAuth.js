const jwt = require('jsonwebtoken');

function optionalAuth(req, res, next) {
  const [scheme, token] = (req.header('Authorization') || '').split(' ');
  try {
    if (scheme === 'Bearer') req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    req.user = undefined;
  }
  next();
}

module.exports = optionalAuth;
