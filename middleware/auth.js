const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('missing token');
    err.statusCode = 401;
    return next(err);
  }
  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.id, username: payload.username };
    next();
  } catch (err) {
    const out = new Error();
    if (err.name === 'TokenExpiredError') {
      out.message = 'token expired';
      out.statusCode = 401;
      return next(out);
    }
    if (err.name === 'JsonWebTokenError') {
      out.message = 'invalid token';
      out.statusCode = 401;
      return next(out);
    }
    out.message = 'authentication failed';
    out.statusCode = 401;
    return next(out);
  }
}

module.exports = { requireAuth };
