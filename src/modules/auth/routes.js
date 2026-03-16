const crypto = require('crypto');
const { handleRouteError, sendError } = require('../../http/errors');
const { validateLoginBody } = require('../../http/validators');

function issueAccessToken(jwt, jwtSecret, jwtExpiresIn, user, sessionId, jti) {
  const token = jwt.sign(
    {
      userId: user.UserId,
      username: user.Username,
      role: user.RoleCode,
      sid: sessionId
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn, jwtid: jti }
  );

  const decoded = jwt.decode(token) || {};
  return {
    token,
    expUnix: Number(decoded.exp || 0),
    jti: String(decoded.jti || jti || '')
  };
}

function buildRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

function toDateFromUnixSeconds(unixSeconds) {
  const sec = Number(unixSeconds || 0);
  if (!Number.isFinite(sec) || sec <= 0) return null;
  return new Date(sec * 1000);
}

function addDays(baseDate, days) {
  const next = new Date(baseDate.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function registerAuthRoutes(app, deps) {
  const {
    bcrypt,
    jwt,
    jwtSecret,
    jwtExpiresIn,
    getClientIp,
    authenticateToken,
    authService
  } = deps;

  app.post('/api/auth/login', deps.loginRateLimit, async (req, res) => {
    const clientIp = getClientIp(req);

    try {
      const { username, password } = validateLoginBody(req.body);

      const user = await authService.getUserByUsername(username);
      if (!user || !user.IsActive) {
        await authService.recordLoginAudit(user?.UserId || null, username, false, 'Invalid credentials', clientIp);
        sendError(res, req, 401, 'Invalid credentials', 'AUTH_INVALID_CREDENTIALS');
        return;
      }

      const ok = await bcrypt.compare(password, user.PasswordHash);
      if (!ok) {
        await authService.recordLoginAudit(user.UserId, username, false, 'Invalid credentials', clientIp);
        sendError(res, req, 401, 'Invalid credentials', 'AUTH_INVALID_CREDENTIALS');
        return;
      }

      await authService.markLastLogin(user.UserId);
      await authService.recordLoginAudit(user.UserId, username, true, 'Login success', clientIp);

      const sessionId = crypto.randomUUID();
      const firstJti = crypto.randomUUID();
      const refreshToken = buildRefreshToken();
      const issued = issueAccessToken(jwt, jwtSecret, jwtExpiresIn, user, sessionId, firstJti);
      const refreshExpiresAt = addDays(new Date(), 30);

      await authService.createUserSession({
        sessionId,
        userId: user.UserId,
        username: user.Username,
        roleCode: user.RoleCode,
        accessJti: issued.jti,
        accessExpiresAt: toDateFromUnixSeconds(issued.expUnix),
        refreshToken,
        refreshExpiresAt,
        clientIp,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 300)
      });

      res.json({
        token: issued.token,
        refreshToken,
        tokenType: 'Bearer',
        expiresAt: issued.expUnix,
        user: {
          userId: user.UserId,
          username: user.Username,
          fullName: user.FullName,
          avatarUrl: user.AvatarUrl || '',
          avatarPosX: Number(user.AvatarPosX ?? 50),
          avatarPosY: Number(user.AvatarPosY ?? 50),
          avatarZoom: Number(user.AvatarZoom ?? 1.35),
          role: user.RoleCode,
          roleName: user.RoleName
        }
      });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/auth/refresh', async (req, res) => {
    try {
      const refreshToken = String(req.body?.refreshToken || '').trim();
      if (!refreshToken) {
        sendError(res, req, 400, 'refreshToken is required', 'AUTH_REFRESH_TOKEN_REQUIRED');
        return;
      }

      const session = await authService.getSessionByRefreshToken(refreshToken);
      if (!session) {
        sendError(res, req, 401, 'Invalid refresh token', 'AUTH_REFRESH_INVALID');
        return;
      }
      if (session.RevokedAt) {
        sendError(res, req, 401, 'Session is revoked', 'AUTH_REFRESH_REVOKED');
        return;
      }
      if (session.RefreshExpiresAt && new Date(session.RefreshExpiresAt).getTime() < Date.now()) {
        sendError(res, req, 401, 'Refresh token is expired', 'AUTH_REFRESH_EXPIRED');
        return;
      }

      const user = await authService.getUserById(session.UserId);
      if (!user || !user.IsActive) {
        sendError(res, req, 401, 'User is not active', 'AUTH_REFRESH_USER_INVALID');
        return;
      }

      const nextJti = crypto.randomUUID();
      const nextIssued = issueAccessToken(jwt, jwtSecret, jwtExpiresIn, user, String(session.SessionId), nextJti);

      await authService.denyToken({
        jti: session.AccessJti,
        sessionId: String(session.SessionId),
        userId: user.UserId,
        expiresAt: session.AccessExpiresAt,
        reason: 'rotated-by-refresh'
      });

      await authService.rotateSessionAccessToken(
        String(session.SessionId),
        nextIssued.jti,
        toDateFromUnixSeconds(nextIssued.expUnix)
      );

      res.json({
        token: nextIssued.token,
        tokenType: 'Bearer',
        expiresAt: nextIssued.expUnix,
        refreshToken
      });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/auth/logout', authenticateToken, async (req, res) => {
    try {
      const sid = String(req.auth?.sid || '').trim();
      const jti = String(req.auth?.jti || '').trim();
      const exp = Number(req.auth?.exp || 0);
      const expDate = toDateFromUnixSeconds(exp);

      if (sid) {
        await authService.revokeSession(sid, 'user-logout');
      }
      if (jti) {
        await authService.denyToken({
          jti,
          sessionId: sid || null,
          userId: Number(req.auth?.userId || 0) || null,
          expiresAt: expDate,
          reason: 'user-logout'
        });
      }

      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req, res) => {
    let dbUser = null;
    try {
      const sid = String(req.auth?.sid || '').trim();
      if (sid) {
        await authService.touchSession(sid);
      }
      dbUser = await authService.getUserById(req.auth.userId);
    } catch (_error) {
      // Ignore touch errors.
    }

    res.json({
      user: {
        userId: req.auth.userId,
        username: dbUser?.Username || req.auth.username,
        fullName: dbUser?.FullName || null,
        avatarUrl: dbUser?.AvatarUrl || '',
        avatarPosX: Number(dbUser?.AvatarPosX ?? 50),
        avatarPosY: Number(dbUser?.AvatarPosY ?? 50),
        avatarZoom: Number(dbUser?.AvatarZoom ?? 1.35),
        role: dbUser?.RoleCode || req.auth.role,
        roleName: dbUser?.RoleName || req.auth.role,
        sessionId: req.auth.sid || null
      },
      token: {
        jti: req.auth.jti || null,
        exp: req.auth.exp || null
      }
    });
  });

  app.post('/api/auth/change-password', authenticateToken, async (req, res) => {
    try {
      const currentPassword = String(req.body?.currentPassword || '');
      const newPassword = String(req.body?.newPassword || '');
      const confirmPassword = String(req.body?.confirmPassword || '');

      if (!currentPassword || !newPassword) {
        sendError(res, req, 400, 'currentPassword/newPassword is required', 'CHANGE_PASSWORD_INVALID_INPUT');
        return;
      }
      if (newPassword.length < 6) {
        sendError(res, req, 400, 'newPassword must be at least 6 chars', 'CHANGE_PASSWORD_WEAK');
        return;
      }
      if (confirmPassword && confirmPassword !== newPassword) {
        sendError(res, req, 400, 'confirmPassword mismatch', 'CHANGE_PASSWORD_CONFIRM_MISMATCH');
        return;
      }

      const user = await authService.getUserById(req.auth.userId);
      if (!user || !user.IsActive) {
        sendError(res, req, 404, 'user not found', 'CHANGE_PASSWORD_USER_NOT_FOUND');
        return;
      }

      const ok = await bcrypt.compare(currentPassword, user.PasswordHash);
      if (!ok) {
        sendError(res, req, 401, 'current password is incorrect', 'CHANGE_PASSWORD_CURRENT_INVALID');
        return;
      }

      const newHash = await bcrypt.hash(newPassword, 10);
      await authService.updatePasswordByUserId(user.UserId, newHash);
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });
}

module.exports = {
  registerAuthRoutes
};
