function getTokenFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  const tokenFromHeader = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const tokenFromQuery = req.query.token ? String(req.query.token) : '';
  return tokenFromHeader || tokenFromQuery;
}

function createAuthenticateToken(jwt, jwtSecret, options = {}) {
  const validateTokenState = typeof options.validateTokenState === 'function'
    ? options.validateTokenState
    : null;

  return async (req, res, next) => {
    const token = getTokenFromRequest(req);
    if (!token) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const payload = jwt.verify(token, jwtSecret);
      if (validateTokenState) {
        const deniedMessage = await validateTokenState(payload, token, req);
        if (deniedMessage) {
          res.status(401).json({ error: deniedMessage });
          return;
        }
      }
      req.auth = payload;
      req.token = token;
      next();
    } catch (error) {
      res.status(401).json({ error: `Invalid token: ${error.message}` });
    }
  };
}

function requireAdmin(req, res, next) {
  if (req.auth?.role !== 'ADMIN') {
    res.status(403).json({ error: 'Admin role is required' });
    return;
  }
  next();
}

module.exports = {
  createAuthenticateToken,
  requireAdmin,
  getTokenFromRequest
};
