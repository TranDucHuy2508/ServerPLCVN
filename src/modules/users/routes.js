const { handleRouteError, sendError } = require('../../http/errors');
const {
  parsePositiveInt,
  validateCreateUserBody,
  validateUpdateUserBody,
  validatePermissionsPayload
} = require('../../http/validators');
const multer = require('multer');

function registerUserAdminRoutes(app, deps) {
  const {
    fs,
    path,
    PUBLIC_DIR,
    listUsers,
    createUser,
    updateUser,
    deleteUser,
    getUserPermissions,
    replaceUserPermissions,
    listDownloadRequests,
    updateDownloadRequestStatus,
    toInt,
    getPool,
    sql,
    getBaseUrl,
    createDownloadShareLink,
    listDownloadShareLinks,
    revokeDownloadShareLink,
    authenticateToken,
    authService
  } = deps;

  const AVATARS_DIR = path.resolve(PUBLIC_DIR, 'avatars');
  fs.mkdirSync(AVATARS_DIR, { recursive: true });
  const avatarUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, AVATARS_DIR),
      filename: (_req, file, cb) => {
        const ext = String(path.extname(file.originalname || '') || '').toLowerCase() || '.png';
        const safeBase = String(path.basename(file.originalname || 'avatar', ext))
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'avatar';
        cb(null, `${safeBase}-${Date.now()}${ext}`);
      }
    }),
    limits: { fileSize: 4 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const mime = String(file.mimetype || '').toLowerCase();
      cb(mime.startsWith('image/') ? null : new Error('avatar must be image file'), mime.startsWith('image/'));
    }
  });

  app.post('/api/admin/users/avatar-upload', avatarUpload.single('avatar'), (req, res) => {
    try {
      if (!req.file) {
        sendError(res, req, 400, 'avatar file is required', 'AVATAR_FILE_REQUIRED');
        return;
      }
      res.status(201).json({
        ok: true,
        avatar: `/admin-assets/avatars/${req.file.filename}`
      });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.get('/api/admin/users', async (_req, res) => {
    try {
      res.json(await listUsers());
    } catch (error) {
      handleRouteError(_req, res, error);
    }
  });

  app.post('/api/admin/users', async (req, res) => {
    try {
      const {
        username,
        password,
        fullName,
        avatarUrl,
        avatarPosX,
        avatarPosY,
        avatarZoom,
        roleCode,
        isActive
      } = validateCreateUserBody(req.body);
      await createUser({
        username,
        password,
        fullName,
        avatarUrl,
        avatarPosX,
        avatarPosY,
        avatarZoom,
        roleCode,
        isActive: isActive !== false
      });
      res.status(201).json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.put('/api/admin/users/:userId', async (req, res) => {
    try {
      const userId = parsePositiveInt(req.params.userId, 'userId');
      const {
        fullName,
        avatarUrl,
        avatarPosX,
        avatarPosY,
        avatarZoom,
        roleCode,
        isActive,
        password
      } = validateUpdateUserBody(req.body);

      await updateUser(userId, {
        fullName,
        avatarUrl,
        avatarPosX,
        avatarPosY,
        avatarZoom,
        roleCode,
        isActive: isActive !== false,
        password
      });
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.delete('/api/admin/users/:userId', async (req, res) => {
    try {
      const userId = parsePositiveInt(req.params.userId, 'userId');
      if (Number(req.auth?.userId || 0) === userId) {
        sendError(res, req, 400, 'cannot delete current login user', 'CANNOT_DELETE_SELF');
        return;
      }
      await deleteUser(userId, req.auth || {});
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.get('/api/admin/users/:userId/permissions', async (req, res) => {
    try {
      const userId = parsePositiveInt(req.params.userId, 'userId');
      res.json(await getUserPermissions(userId));
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.put('/api/admin/users/:userId/permissions', async (req, res) => {
    try {
      const userId = parsePositiveInt(req.params.userId, 'userId');
      const permissions = validatePermissionsPayload(req.body, toInt);

      await replaceUserPermissions(userId, permissions, {
        userId: toInt(req.body?.actorUserId, 0) || null,
        actorName: req.body?.actorName || req.body?.reviewedBy || 'admin-ui'
      });
      res.json({ ok: true, count: permissions.length });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.get('/api/admin/download-requests', async (req, res) => {
    try {
      const status = req.query.status ? String(req.query.status) : '';
      res.json(await listDownloadRequests(status));
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/admin/download-requests/:requestId/approve', async (req, res) => {
    try {
      const requestId = parsePositiveInt(req.params.requestId, 'requestId');
      const affected = await updateDownloadRequestStatus(
        requestId,
        'APPROVED',
        req.body?.reviewedBy || 'admin',
        req.body?.note || null,
        toInt(req.body?.expiresMinutes, 60)
      );
      if (!affected) {
        sendError(res, req, 404, 'pending request not found', 'REQUEST_NOT_FOUND');
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/admin/download-requests/:requestId/reject', async (req, res) => {
    try {
      const requestId = parsePositiveInt(req.params.requestId, 'requestId');
      const note = String(req.body?.note || '').trim();
      if (!note) {
        sendError(res, req, 400, 'reject note is required', 'REJECT_NOTE_REQUIRED');
        return;
      }
      const affected = await updateDownloadRequestStatus(
        requestId,
        'REJECTED',
        req.body?.reviewedBy || 'admin',
        note,
        0
      );
      if (!affected) {
        sendError(res, req, 404, 'pending request not found', 'REQUEST_NOT_FOUND');
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.get('/api/download-requests/mine', authenticateToken, async (req, res) => {
    try {
      const pool = await getPool();
      const result = await pool
        .request()
        .input('userId', sql.Int, req.auth.userId)
        .query(`
          SELECT TOP 100 RequestId, SoftwareId, FileName, Status, RequestedAt, ReviewedAt, ReviewedBy, ReviewNote, ExpiresAt
          FROM DownloadRequests
          WHERE UserId = @userId
          ORDER BY RequestedAt DESC
        `);
      res.json(result.recordset);
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.get('/api/admin/tokens', async (req, res) => {
    try {
      const status = String(req.query.status || 'active').trim().toLowerCase();
      const username = String(req.query.username || '').trim();
      const top = parsePositiveInt(req.query.top || 300, 'top');
      const rows = await authService.listTokenSessions({ status, username, top });
      res.json(rows);
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/admin/tokens/:sessionId/revoke', async (req, res) => {
    try {
      const sessionId = String(req.params.sessionId || '').trim();
      if (!sessionId) {
        sendError(res, req, 400, 'sessionId is required', 'TOKEN_SESSION_REQUIRED');
        return;
      }
      const reason = String(req.body?.reason || 'blocked-by-admin').trim();
      const ok = await authService.denySessionAccessToken(sessionId, reason);
      if (!ok) {
        sendError(res, req, 404, 'session not found', 'TOKEN_SESSION_NOT_FOUND');
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/admin/tokens/jti/:jti/block', async (req, res) => {
    try {
      const jti = String(req.params.jti || '').trim();
      if (!jti) {
        sendError(res, req, 400, 'jti is required', 'TOKEN_JTI_REQUIRED');
        return;
      }
      await authService.denyToken({
        jti,
        reason: String(req.body?.reason || 'blocked-by-admin').trim() || 'blocked-by-admin'
      });
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.get('/api/admin/share-links', async (req, res) => {
    try {
      const status = String(req.query.status || 'active').trim().toLowerCase();
      const top = Math.max(1, Math.min(1000, toInt(req.query.top, 200)));
      const rows = await listDownloadShareLinks({ status, top });
      res.json(rows);
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/admin/share-links', async (req, res) => {
    try {
      const softwareId = String(req.body?.softwareId || '').trim();
      if (!softwareId) {
        sendError(res, req, 400, 'softwareId is required', 'SHARE_SOFTWARE_REQUIRED');
        return;
      }
      const expiresMinutes = Math.max(1, Math.min(60 * 24 * 30, toInt(req.body?.expiresMinutes, 120)));
      const maxDownloads = Math.max(1, Math.min(1000, toInt(req.body?.maxDownloads, 1)));
      const note = String(req.body?.note || '').trim();
      const createdByName = String(req.auth?.username || req.body?.createdBy || 'admin-ui').trim();
      const createdByUserId = Number(req.auth?.userId || 0) || null;
      const created = await createDownloadShareLink({
        softwareId,
        expiresMinutes,
        maxDownloads,
        note,
        createdByName,
        createdByUserId
      });
      const shareUrl = `${getBaseUrl(req)}/share/download/${encodeURIComponent(created.token)}`;
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(shareUrl)}`;
      res.status(201).json({
        ok: true,
        shareId: created.ShareId,
        shareUrl,
        qrImageUrl,
        expiresAt: created.ExpiresAt,
        maxDownloads: created.MaxDownloads,
        usedCount: created.UsedCount,
        tokenHint: created.TokenHint
      });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });

  app.post('/api/admin/share-links/:shareId/revoke', async (req, res) => {
    try {
      const shareId = parsePositiveInt(req.params.shareId, 'shareId');
      const reason = String(req.body?.reason || 'revoked-by-admin').trim();
      const ok = await revokeDownloadShareLink(shareId, reason);
      if (!ok) {
        sendError(res, req, 404, 'share link not found or already revoked', 'SHARE_LINK_NOT_FOUND');
        return;
      }
      res.json({ ok: true });
    } catch (error) {
      handleRouteError(req, res, error);
    }
  });
}

module.exports = {
  registerUserAdminRoutes
};
