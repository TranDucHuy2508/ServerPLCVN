function createAuthService({ sql, getPool }) {
  async function recordLoginAudit(userId, username, isSuccess, message, clientIp) {
    const pool = await getPool();
    await pool
      .request()
      .input('userId', sql.Int, userId || null)
      .input('username', sql.NVarChar(100), username || null)
      .input('isSuccess', sql.Bit, isSuccess ? 1 : 0)
      .input('message', sql.NVarChar(300), message || null)
      .input('clientIp', sql.NVarChar(64), clientIp || null)
      .query(`
      INSERT INTO UserLoginAudits(UserId, Username, IsSuccess, Message, ClientIp)
      VALUES (@userId, @username, @isSuccess, @message, @clientIp)
    `);
  }

  async function getUserByUsername(username) {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('username', sql.NVarChar(100), username)
      .query(`
      SELECT u.UserId, u.Username, u.PasswordHash, u.FullName, u.AvatarUrl, u.AvatarPosX, u.AvatarPosY, u.AvatarZoom, u.IsActive,
             r.RoleCode, r.RoleName
      FROM Users u
      JOIN Roles r ON r.RoleId = u.RoleId
      WHERE u.Username = @username
    `);

    return result.recordset[0] || null;
  }

  async function markLastLogin(userId) {
    const pool = await getPool();
    await pool
      .request()
      .input('userId', sql.Int, userId)
      .query('UPDATE Users SET LastLoginAt = SYSUTCDATETIME() WHERE UserId = @userId');
  }

  async function getUserById(userId) {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('userId', sql.Int, userId)
      .query(`
      SELECT u.UserId, u.Username, u.PasswordHash, u.FullName, u.AvatarUrl, u.AvatarPosX, u.AvatarPosY, u.AvatarZoom, u.IsActive,
             r.RoleCode, r.RoleName
      FROM Users u
      JOIN Roles r ON r.RoleId = u.RoleId
      WHERE u.UserId = @userId
    `);

    return result.recordset[0] || null;
  }

  async function updatePasswordByUserId(userId, passwordHash) {
    const pool = await getPool();
    await pool
      .request()
      .input('userId', sql.Int, userId)
      .input('passwordHash', sql.NVarChar(300), passwordHash)
      .query(`
      UPDATE Users
      SET PasswordHash = @passwordHash
      WHERE UserId = @userId
    `);
  }

  async function createUserSession(session) {
    const pool = await getPool();
    await pool
      .request()
      .input('sessionId', sql.UniqueIdentifier, session.sessionId)
      .input('userId', sql.Int, session.userId)
      .input('username', sql.NVarChar(100), session.username || null)
      .input('roleCode', sql.NVarChar(50), session.roleCode || null)
      .input('accessJti', sql.NVarChar(80), session.accessJti || null)
      .input('accessExpiresAt', sql.DateTime2, session.accessExpiresAt || null)
      .input('refreshToken', sql.NVarChar(200), session.refreshToken)
      .input('refreshExpiresAt', sql.DateTime2, session.refreshExpiresAt || null)
      .input('clientIp', sql.NVarChar(64), session.clientIp || null)
      .input('userAgent', sql.NVarChar(300), session.userAgent || null)
      .query(`
      INSERT INTO UserSessions(
        SessionId, UserId, Username, RoleCode,
        AccessJti, AccessExpiresAt,
        RefreshToken, RefreshExpiresAt,
        ClientIp, UserAgent
      )
      VALUES(
        @sessionId, @userId, @username, @roleCode,
        @accessJti, @accessExpiresAt,
        @refreshToken, @refreshExpiresAt,
        @clientIp, @userAgent
      )
    `);
  }

  async function getSessionByRefreshToken(refreshToken) {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('refreshToken', sql.NVarChar(200), refreshToken)
      .query(`
      SELECT TOP 1 *
      FROM UserSessions
      WHERE RefreshToken = @refreshToken
    `);
    return result.recordset[0] || null;
  }

  async function getSessionById(sessionId) {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('sessionId', sql.UniqueIdentifier, sessionId)
      .query(`
      SELECT TOP 1 *
      FROM UserSessions
      WHERE SessionId = @sessionId
    `);
    return result.recordset[0] || null;
  }

  async function touchSession(sessionId) {
    if (!sessionId) return;
    const pool = await getPool();
    await pool
      .request()
      .input('sessionId', sql.UniqueIdentifier, sessionId)
      .query(`
      UPDATE UserSessions
      SET LastSeenAt = SYSUTCDATETIME()
      WHERE SessionId = @sessionId
    `);
  }

  async function rotateSessionAccessToken(sessionId, nextJti, nextAccessExpiresAt) {
    const pool = await getPool();
    await pool
      .request()
      .input('sessionId', sql.UniqueIdentifier, sessionId)
      .input('nextJti', sql.NVarChar(80), nextJti)
      .input('nextAccessExpiresAt', sql.DateTime2, nextAccessExpiresAt || null)
      .query(`
      UPDATE UserSessions
      SET AccessJti = @nextJti,
          AccessExpiresAt = @nextAccessExpiresAt,
          LastSeenAt = SYSUTCDATETIME()
      WHERE SessionId = @sessionId
    `);
  }

  async function revokeSession(sessionId, reason = null) {
    const pool = await getPool();
    await pool
      .request()
      .input('sessionId', sql.UniqueIdentifier, sessionId)
      .input('reason', sql.NVarChar(300), reason || null)
      .query(`
      UPDATE UserSessions
      SET RevokedAt = SYSUTCDATETIME(),
          RevokeReason = @reason
      WHERE SessionId = @sessionId
        AND RevokedAt IS NULL
    `);
  }

  async function denyToken({ jti, sessionId = null, userId = null, expiresAt = null, reason = null }) {
    if (!jti) return;
    const pool = await getPool();
    await pool
      .request()
      .input('jti', sql.NVarChar(80), jti)
      .input('sessionId', sql.UniqueIdentifier, sessionId || null)
      .input('userId', sql.Int, userId || null)
      .input('expiresAt', sql.DateTime2, expiresAt || null)
      .input('reason', sql.NVarChar(300), reason || null)
      .query(`
      MERGE TokenDenyList AS target
      USING (SELECT @jti AS Jti) AS source
      ON target.Jti = source.Jti
      WHEN MATCHED THEN
        UPDATE SET
          SessionId = COALESCE(@sessionId, target.SessionId),
          UserId = COALESCE(@userId, target.UserId),
          ExpiresAt = COALESCE(@expiresAt, target.ExpiresAt),
          Reason = COALESCE(@reason, target.Reason)
      WHEN NOT MATCHED THEN
        INSERT (Jti, SessionId, UserId, ExpiresAt, Reason)
        VALUES (@jti, @sessionId, @userId, @expiresAt, @reason);
    `);
  }

  async function isTokenDenied(jti) {
    if (!jti) return false;
    const pool = await getPool();
    const result = await pool
      .request()
      .input('jti', sql.NVarChar(80), jti)
      .query(`
      SELECT TOP 1 1 AS Hit
      FROM TokenDenyList
      WHERE Jti = @jti
        AND (ExpiresAt IS NULL OR ExpiresAt >= SYSUTCDATETIME())
    `);
    return Boolean(result.recordset[0]?.Hit);
  }

  async function listTokenSessions({ status = 'active', username = '', top = 300 } = {}) {
    const pool = await getPool();
    const request = pool.request()
      .input('topN', sql.Int, Number(top) > 0 ? Number(top) : 300);

    let where = '';
    const normalized = String(status || '').toLowerCase();
    if (normalized === 'active') {
      where += ` WHERE s.RevokedAt IS NULL AND s.AccessExpiresAt >= SYSUTCDATETIME() `;
    } else if (normalized === 'revoked') {
      where += ` WHERE s.RevokedAt IS NOT NULL `;
    } else if (normalized === 'expired') {
      where += ` WHERE s.RevokedAt IS NULL AND s.AccessExpiresAt < SYSUTCDATETIME() `;
    }

    const keyword = String(username || '').trim();
    if (keyword) {
      request.input('keyword', sql.NVarChar(120), `%${keyword}%`);
      where += where ? ` AND s.Username LIKE @keyword ` : ` WHERE s.Username LIKE @keyword `;
    }

    const result = await request.query(`
      SELECT TOP (@topN)
        s.SessionId, s.UserId, s.Username, s.RoleCode,
        s.AccessJti, s.AccessExpiresAt,
        s.RefreshToken, s.RefreshExpiresAt,
        s.ClientIp, s.UserAgent, s.CreatedAt, s.LastSeenAt,
        s.RevokedAt, s.RevokeReason,
        DATEDIFF(SECOND, SYSUTCDATETIME(), s.AccessExpiresAt) AS AccessRemainingSeconds,
        DATEDIFF(SECOND, SYSUTCDATETIME(), s.RefreshExpiresAt) AS RefreshRemainingSeconds
      FROM UserSessions s
      ${where}
      ORDER BY s.CreatedAt DESC
    `);

    return result.recordset;
  }

  async function denySessionAccessToken(sessionId, reason) {
    const session = await getSessionById(sessionId);
    if (!session) return false;
    await revokeSession(sessionId, reason);
    await denyToken({
      jti: session.AccessJti,
      sessionId,
      userId: session.UserId,
      expiresAt: session.AccessExpiresAt,
      reason: reason || 'admin-block'
    });
    return true;
  }

  return {
    recordLoginAudit,
    getUserByUsername,
    markLastLogin,
    getUserById,
    updatePasswordByUserId,
    createUserSession,
    getSessionByRefreshToken,
    getSessionById,
    touchSession,
    rotateSessionAccessToken,
    revokeSession,
    denyToken,
    isTokenDenied,
    listTokenSessions,
    denySessionAccessToken
  };
}

module.exports = {
  createAuthService
};
