const jwt = require('jsonwebtoken');

function readBearerToken(req) {
  const [scheme, token] = (req.header('Authorization') || '').split(' ');
  return scheme === 'Bearer' ? token : null;
}

function auth(req, res, next) {
  const token = readBearerToken(req);
  if (!token) return res.status(401).json({ message: 'Access denied. No token provided.' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

module.exports = auth;
