const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const {
  readJsonArray,
  writeJsonArray,
  slugify,
  inferInstallType,
  defaultSilentCommand,
  withDownloadUrl,
  parseListValue
} = require('./repository-utils');
const { DATA_FILE, INSTALLERS_DIR, PORT } = require('./config');
const { sql, getPool } = require('./db');
const { createAuthenticateToken, requireAdmin } = require('./modules/auth/middleware');
const { createAuthService } = require('./modules/auth/service');
const { registerAuthRoutes } = require('./modules/auth/routes');
const { registerSoftwareRoutes } = require('./modules/software/routes');
const { registerFileRoutes } = require('./modules/files/routes');
const { registerUserAdminRoutes } = require('./modules/users/routes');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const ADMIN_FILE = path.join(PUBLIC_DIR, 'admin.html');
const LOGIN_FILE = path.join(PUBLIC_DIR, 'login.html');
const SHARED_ASSETS_DIR = path.join(__dirname, '..', '..', 'assets');
const JWT_SECRET = process.env.JWT_SECRET || 'change_me_very_strong_secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';
const LOGIN_RATE_LIMIT_MAX = toInt(process.env.LOGIN_RATE_LIMIT_MAX, 10);
const LOGIN_RATE_LIMIT_WINDOW_MS = toInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);
const DOWNLOAD_RATE_LIMIT_MAX = toInt(process.env.DOWNLOAD_RATE_LIMIT_MAX, 120);
const DOWNLOAD_RATE_LIMIT_WINDOW_MS = toInt(process.env.DOWNLOAD_RATE_LIMIT_WINDOW_MS, 60 * 1000);
const HEARTBEAT_ONLINE_WINDOW_SECONDS = toInt(process.env.HEARTBEAT_ONLINE_WINDOW_SECONDS, 15);

const app = express();

fs.mkdirSync(INSTALLERS_DIR, { recursive: true });

function normalizeRelativePath(rawPath) {
  const normalized = String(rawPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/');
  if (!normalized) return '';
  if (normalized.includes('..')) {
    throw new Error('invalid path');
  }
  return normalized;
}

function resolveInsideInstallers(relativePath = '') {
  const safeRelative = normalizeRelativePath(relativePath);
  const fullPath = path.resolve(INSTALLERS_DIR, safeRelative);
  const installersRoot = path.resolve(INSTALLERS_DIR);
  if (!fullPath.startsWith(installersRoot)) {
    throw new Error('path out of installers root');
  }
  return { safeRelative, fullPath };
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    try {
      const folder = req.body?.folder || '';
      const { safeRelative, fullPath } = resolveInsideInstallers(folder);
      fs.mkdirSync(fullPath, { recursive: true });
      req.uploadFolderRelative = safeRelative;
      cb(null, fullPath);
    } catch (error) {
      cb(error);
    }
  },
  filename: (_req, file, cb) => cb(null, file.originalname)
});
const upload = multer({ storage });

function createInMemoryRateLimiter({ windowMs, max, keyResolver }) {
  const store = new Map();
  return (req, res, next) => {
    const key = String(keyResolver(req) || '');
    if (!key) {
      next();
      return;
    }

    const now = Date.now();
    const current = store.get(key);
    if (!current || current.expiresAt <= now) {
      store.set(key, { count: 1, expiresAt: now + windowMs });
      next();
      return;
    }

    current.count += 1;
    if (current.count > max) {
      const retryAfter = Math.max(1, Math.ceil((current.expiresAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      res.status(429).json({
        error: 'Too many requests',
        requestId: req.requestId || ''
      });
      return;
    }

    store.set(key, current);
    next();
  };
}

const loginRateLimit = createInMemoryRateLimiter({
  windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
  max: LOGIN_RATE_LIMIT_MAX,
  keyResolver: (req) => `login:${getClientIp(req)}`
});

const downloadRateLimit = createInMemoryRateLimiter({
  windowMs: DOWNLOAD_RATE_LIMIT_WINDOW_MS,
  max: DOWNLOAD_RATE_LIMIT_MAX,
  keyResolver: (req) => `download:${req.auth?.userId || 'anon'}:${getClientIp(req)}`
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use((req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
});
app.use((req, res, next) => {
  if (process.env.LOG_REQUESTS !== '1') {
    next();
    return;
  }
  const startedAt = Date.now();
  res.on('finish', () => {
    const cost = Date.now() - startedAt;
    console.log(`[${req.requestId}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${cost}ms)`);
  });
  next();
});
app.use('/admin-assets', express.static(PUBLIC_DIR));
app.use('/shared-assets', express.static(SHARED_ASSETS_DIR));

app.get('/', (_req, res) => {
  res.redirect('/admin');
});

app.get('/admin', (_req, res) => {
  res.sendFile(ADMIN_FILE);
});

app.get('/admin/', (_req, res) => {
  res.sendFile(ADMIN_FILE);
});

app.get('/login', (_req, res) => {
  res.sendFile(LOGIN_FILE);
});

app.get('/login/', (_req, res) => {
  res.sendFile(LOGIN_FILE);
});

function getBaseUrl(req) {
  return `${req.protocol}://${req.get('host')}`;
}

function toInt(value, fallback = 0) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.floor(parsed));
}

function normalizeCategoryText(rawValue, softwareId = '') {
  const raw = String(rawValue || '').trim();
  if (!raw) return 'Khác';

  const byIdFallback = {
    'google-chrome': 'Trình duyệt',
    '7zip': 'Tiện ích',
    'nodejs': 'Phát triển',
    'vscode': 'Phát triển',
    'git': 'Phát triển',
    'teamviewer': 'Điều khiển từ xa',
    'anydesk': 'Điều khiển từ xa',
    'notepad-plus-plus': 'Tiện ích',
    'mysql': 'Cơ sở dữ liệu',
    'mssql': 'Cơ sở dữ liệu',
    'gx-works': 'Tự động hóa',
    'microsoft-office': 'Văn phòng',
    'easybuilder-pro': 'Tự động hóa',
    'tia-portal': 'Phần mềm tự động hóa'
  };

  const canonical = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const known = {
    'trinh duyet': 'Trình duyệt',
    'tien ich': 'Tiện ích',
    'phat trien': 'Phát triển',
    'dieu khien tu xa': 'Điều khiển từ xa',
    'co so du lieu': 'Cơ sở dữ liệu',
    'tu dong hoa': 'Tự động hóa',
    'van phong': 'Văn phòng',
    'phan mem tu dong hoa': 'Phần mềm tự động hóa'
  };

  if (known[canonical]) {
    return known[canonical];
  }

  if (raw.includes('?') || /Ã|á»|Ä|�/.test(raw)) {
    return byIdFallback[String(softwareId || '')] || 'Khác';
  }

  return raw;
}

function normalizeVersions(versions, fallbackInstallType = 'exe', existingVersions = []) {
  const input = Array.isArray(versions) ? versions : existingVersions;
  return input
    .filter((v) => v && typeof v === 'object' && v.version)
    .map((v, idx) => {
      const fileName = v.file_name || '';
      const installType = v.install_type || (fileName ? inferInstallType(fileName) : fallbackInstallType);
      return {
        version_id: v.version_id || `${slugify(v.version)}-${idx + 1}`,
        version: String(v.version),
        file_name: fileName,
        install_type: installType,
        release_date: v.release_date || '',
        silent_install_command: v.silent_install_command || defaultSilentCommand(installType),
        checksum: v.checksum || { algorithm: 'sha256', value: '' },
        notes: v.notes || '',
        is_recommended: Boolean(v.is_recommended),
        storage_provider: v.storage_provider || (fileName ? 'local' : 'url'),
        storage_url: v.storage_url || '',
        storage_path: v.storage_path || ''
      };
    });
}

function normalizeSoftware(payload, existing = null) {
  const fileName = payload.file_name || (existing ? existing.file_name : '');
  const installType = payload.install_type || (fileName ? inferInstallType(fileName) : (existing?.install_type || 'exe'));
  const versions = normalizeVersions(payload.versions, installType, existing?.versions || []);
  const storageProvider = payload.storage_provider || existing?.storage_provider || (fileName ? 'local' : 'url');
  const storageUrl = payload.storage_url || existing?.storage_url || '';
  const resolvedDownloadUrl = storageProvider === 'url'
    ? (storageUrl || payload.download_url || existing?.download_url || '')
    : (payload.download_url || existing?.download_url || '');

  return {
    id: payload.id || existing?.id || slugify(payload.name || fileName || Date.now()),
    name: payload.name || existing?.name || fileName || 'Unknown Software',
    version: payload.version || existing?.version || 'latest',
    download_url: resolvedDownloadUrl,
    install_type: installType,
    silent_install_command: payload.silent_install_command || existing?.silent_install_command || defaultSilentCommand(installType),
    checksum: payload.checksum || existing?.checksum || { algorithm: 'sha256', value: '' },
    category: normalizeCategoryText(payload.category || existing?.category || 'Khác', payload.id || existing?.id || ''),
    icon: payload.icon || existing?.icon || '',
    architecture: payload.architecture || existing?.architecture || 'x64',
    file_name: fileName,
    estimated_size_mb: Number(payload.estimated_size_mb || existing?.estimated_size_mb || 0),
    requires_admin: payload.requires_admin !== undefined ? Boolean(payload.requires_admin) : Boolean(existing?.requires_admin),
    requires_approval: payload.requires_approval !== undefined ? Boolean(payload.requires_approval) : Boolean(existing?.requires_approval),
    dependencies: parseListValue(payload.dependencies || existing?.dependencies),
    detection_keywords: parseListValue(payload.detection_keywords || existing?.detection_keywords),
    download_limit_per_day: toInt(payload.download_limit_per_day, toInt(existing?.download_limit_per_day, 0)),
    per_user_daily_limit: toInt(payload.per_user_daily_limit, toInt(existing?.per_user_daily_limit, 0)),
    file_type: payload.file_type || existing?.file_type || path.extname(fileName || '').replace('.', '').toLowerCase(),
    storage_provider: storageProvider,
    storage_url: storageUrl,
    storage_path: payload.storage_path || existing?.storage_path || (fileName ? `installers/${fileName}` : ''),
    description: payload.description || existing?.description || '',
    vendor: payload.vendor || existing?.vendor || '',
    homepage: payload.homepage || existing?.homepage || '',
    recommendation: {
      min_ram_gb: toInt(payload?.recommendation?.min_ram_gb, toInt(existing?.recommendation?.min_ram_gb, 0)),
      min_disk_gb: toInt(payload?.recommendation?.min_disk_gb, toInt(existing?.recommendation?.min_disk_gb, 0)),
      min_cpu_cores: toInt(payload?.recommendation?.min_cpu_cores, toInt(existing?.recommendation?.min_cpu_cores, 0)),
      note: payload?.recommendation?.note || existing?.recommendation?.note || ''
    },
    versions
  };
}

function scanInstallersAndMerge(currentList) {
  const files = [];

  function walk(relativeDir = '') {
    const { fullPath } = resolveInsideInstallers(relativeDir);
    const entries = fs.readdirSync(fullPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const childRel = normalizeRelativePath(path.posix.join(relativeDir.replace(/\\/g, '/'), entry.name));
      if (entry.isDirectory()) {
        walk(childRel);
      } else {
        files.push(childRel);
      }
    }
  }

  walk('');
  const list = [...currentList];

  for (const fileName of files) {
    const existing = list.find((item) => item.file_name === fileName);
    if (existing) continue;

    const baseName = path.basename(fileName);
    const nameNoExt = path.basename(baseName, path.extname(baseName));
    const installType = inferInstallType(fileName);
    list.push({
      id: slugify(nameNoExt),
      name: nameNoExt,
      version: 'latest',
      download_url: '',
      install_type: installType,
      silent_install_command: defaultSilentCommand(installType),
      checksum: { algorithm: 'sha256', value: '' },
      category: 'Khác',
      icon: '',
      architecture: 'x64',
      file_name: fileName,
      estimated_size_mb: 0,
      requires_admin: true,
      requires_approval: false,
      dependencies: [],
      detection_keywords: [nameNoExt],
      download_limit_per_day: 0,
      per_user_daily_limit: 0,
      versions: [],
      file_type: path.extname(fileName).replace('.', '').toLowerCase(),
      storage_provider: 'local',
      storage_url: '',
      storage_path: `installers/${fileName}`,
      description: '',
      vendor: '',
      homepage: '',
      recommendation: {
        min_ram_gb: 0,
        min_disk_gb: 0,
        min_cpu_cores: 0,
        note: ''
      }
    });
  }

  return list;
}

function getClientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').slice(0, 64);
}

function sanitizeHeartbeatText(value, maxLen = 120) {
  return String(value || '')
    .trim()
    .slice(0, maxLen);
}

async function upsertClientHeartbeat(user, payload, clientIp) {
  const pool = await getPool();
  const userId = toInt(user?.userId, 0);
  if (!userId) return;

  const username = sanitizeHeartbeatText(user?.username, 100) || `user-${userId}`;
  const clientIdRaw = sanitizeHeartbeatText(payload?.clientId, 120);
  const machineName = sanitizeHeartbeatText(payload?.machineName, 120);
  const appVersion = sanitizeHeartbeatText(payload?.appVersion, 40);
  const appType = sanitizeHeartbeatText(payload?.appType, 40) || 'desktop-client';

  const clientId = clientIdRaw || machineName || `${username}-default`;

  await pool.request()
    .input('userId', sql.Int, userId)
    .input('username', sql.NVarChar(100), username)
    .input('clientId', sql.NVarChar(120), clientId)
    .input('machineName', sql.NVarChar(120), machineName || null)
    .input('appVersion', sql.NVarChar(40), appVersion || null)
    .input('appType', sql.NVarChar(40), appType)
    .input('clientIp', sql.NVarChar(64), sanitizeHeartbeatText(clientIp, 64) || null)
    .query(`
      MERGE ClientHeartbeats AS target
      USING (SELECT @userId AS UserId, @clientId AS ClientId) AS source
      ON target.UserId = source.UserId AND target.ClientId = source.ClientId
      WHEN MATCHED THEN
        UPDATE SET
          Username = @username,
          MachineName = @machineName,
          AppVersion = @appVersion,
          AppType = @appType,
          LastIp = @clientIp,
          LastSeenAt = SYSUTCDATETIME()
      WHEN NOT MATCHED THEN
        INSERT (UserId, Username, ClientId, MachineName, AppVersion, AppType, LastIp, LastSeenAt)
        VALUES (@userId, @username, @clientId, @machineName, @appVersion, @appType, @clientIp, SYSUTCDATETIME());
    `);
}

async function getHeartbeatOnlineStats() {
  const pool = await getPool();
  const result = await pool.request()
    .input('windowSeconds', sql.Int, HEARTBEAT_ONLINE_WINDOW_SECONDS)
    .query(`
      SELECT
        COUNT(1) AS OnlineClients,
        COUNT(DISTINCT UserId) AS OnlineUsers
      FROM ClientHeartbeats
      WHERE LastSeenAt >= DATEADD(SECOND, -@windowSeconds, SYSUTCDATETIME())
    `);

  const row = result.recordset[0] || {};
  return {
    onlineUsers: Number(row.OnlineUsers || 0),
    onlineClients: Number(row.OnlineClients || 0)
  };
}

const authService = createAuthService({ sql, getPool });

async function validateTokenState(payload) {
  const jti = String(payload?.jti || '').trim();
  const sid = String(payload?.sid || '').trim();

  if (jti) {
    const denied = await authService.isTokenDenied(jti);
    if (denied) {
      return 'Token was revoked';
    }
  }

  if (sid) {
    const session = await authService.getSessionById(sid);
    if (!session) {
      return 'Session not found';
    }
    if (session.RevokedAt) {
      return 'Session was revoked';
    }
  }

  return '';
}

const authenticateToken = createAuthenticateToken(jwt, JWT_SECRET, {
  validateTokenState
});

function getServerLocalDayMinute() {
  const now = new Date();
  return {
    day: now.getDay(),
    minute: (now.getHours() * 60) + now.getMinutes()
  };
}

function firstPositive(values) {
  const positives = values
    .map((v) => Number(v || 0))
    .filter((v) => Number.isFinite(v) && v > 0);
  if (!positives.length) return 0;
  return Math.min(...positives);
}

async function computeSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('error', reject);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

function buildCloudRedirectUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '';
  if (!value.includes('onedrive') && !value.includes('1drv.ms')) return value;

  try {
    const parsed = new URL(value);
    if (!parsed.searchParams.has('download')) {
      parsed.searchParams.set('download', '1');
    }
    return parsed.toString();
  } catch (_error) {
    return value;
  }
}

async function ensureDatabaseObjects() {
  const pool = await getPool();
  await pool.request().query(`
    IF OBJECT_ID('dbo.UserLoginAudits', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.UserLoginAudits (
        AuditId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UserId INT NULL,
        Username NVARCHAR(100) NULL,
        IsSuccess BIT NOT NULL,
        Message NVARCHAR(300) NULL,
        ClientIp NVARCHAR(64) NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserLoginAudits_CreatedAt DEFAULT SYSUTCDATETIME()
      );
    END

    IF OBJECT_ID('dbo.DownloadEvents', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.DownloadEvents (
        DownloadId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UserId INT NULL,
        Username NVARCHAR(100) NULL,
        SoftwareId NVARCHAR(100) NOT NULL,
        FileName NVARCHAR(260) NULL,
        IsAllowed BIT NOT NULL,
        Reason NVARCHAR(300) NULL,
        ClientIp NVARCHAR(64) NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_DownloadEvents_CreatedAt DEFAULT SYSUTCDATETIME()
      );
      CREATE INDEX IX_DownloadEvents_SoftwareId_CreatedAt ON dbo.DownloadEvents(SoftwareId, CreatedAt);
      CREATE INDEX IX_DownloadEvents_UserId_SoftwareId_CreatedAt ON dbo.DownloadEvents(UserId, SoftwareId, CreatedAt);
    END

    IF COL_LENGTH('dbo.UserSoftwarePermissions', 'MaxDownloadsPerDay') IS NULL
    BEGIN
      ALTER TABLE dbo.UserSoftwarePermissions ADD MaxDownloadsPerDay INT NULL;
    END

    IF COL_LENGTH('dbo.Users', 'AvatarUrl') IS NULL
    BEGIN
      ALTER TABLE dbo.Users ADD AvatarUrl NVARCHAR(500) NULL;
    END

    IF COL_LENGTH('dbo.Users', 'AvatarPosX') IS NULL
    BEGIN
      ALTER TABLE dbo.Users ADD AvatarPosX INT NOT NULL CONSTRAINT DF_Users_AvatarPosX DEFAULT 50;
    END

    IF COL_LENGTH('dbo.Users', 'AvatarPosY') IS NULL
    BEGIN
      ALTER TABLE dbo.Users ADD AvatarPosY INT NOT NULL CONSTRAINT DF_Users_AvatarPosY DEFAULT 50;
    END

    IF COL_LENGTH('dbo.Users', 'AvatarZoom') IS NULL
    BEGIN
      ALTER TABLE dbo.Users ADD AvatarZoom DECIMAL(4,2) NOT NULL CONSTRAINT DF_Users_AvatarZoom DEFAULT 1.35;
    END

    IF OBJECT_ID('dbo.Roles', 'U') IS NOT NULL
    BEGIN
      UPDATE dbo.Roles SET RoleName = N'Quản trị' WHERE RoleCode = N'ADMIN' AND (RoleName IS NULL OR RoleName <> N'Quản trị');
      UPDATE dbo.Roles SET RoleName = N'Người dùng client' WHERE RoleCode = N'CLIENT' AND (RoleName IS NULL OR RoleName <> N'Người dùng client');
    END

    IF OBJECT_ID('dbo.DownloadRequests', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.DownloadRequests (
        RequestId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UserId INT NOT NULL,
        Username NVARCHAR(100) NOT NULL,
        SoftwareId NVARCHAR(100) NOT NULL,
        FileName NVARCHAR(260) NULL,
        Status NVARCHAR(20) NOT NULL CONSTRAINT DF_DownloadRequests_Status DEFAULT N'PENDING',
        RequestedAt DATETIME2(0) NOT NULL CONSTRAINT DF_DownloadRequests_RequestedAt DEFAULT SYSUTCDATETIME(),
        ReviewedAt DATETIME2(0) NULL,
        ReviewedBy NVARCHAR(100) NULL,
        ReviewNote NVARCHAR(300) NULL,
        ExpiresAt DATETIME2(0) NULL
      );
      CREATE INDEX IX_DownloadRequests_Status_RequestedAt ON dbo.DownloadRequests(Status, RequestedAt);
      CREATE INDEX IX_DownloadRequests_User_Software ON dbo.DownloadRequests(UserId, SoftwareId, RequestedAt);
    END

    IF OBJECT_ID('dbo.UserSessions', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.UserSessions (
        SessionId UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        UserId INT NOT NULL,
        Username NVARCHAR(100) NOT NULL,
        RoleCode NVARCHAR(50) NULL,
        AccessJti NVARCHAR(80) NULL,
        AccessExpiresAt DATETIME2(0) NULL,
        RefreshToken NVARCHAR(200) NOT NULL UNIQUE,
        RefreshExpiresAt DATETIME2(0) NULL,
        ClientIp NVARCHAR(64) NULL,
        UserAgent NVARCHAR(300) NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserSessions_CreatedAt DEFAULT SYSUTCDATETIME(),
        LastSeenAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserSessions_LastSeenAt DEFAULT SYSUTCDATETIME(),
        RevokedAt DATETIME2(0) NULL,
        RevokeReason NVARCHAR(300) NULL
      );
      CREATE INDEX IX_UserSessions_UserId_CreatedAt ON dbo.UserSessions(UserId, CreatedAt DESC);
      CREATE INDEX IX_UserSessions_AccessJti ON dbo.UserSessions(AccessJti);
      CREATE INDEX IX_UserSessions_RefreshExpiresAt ON dbo.UserSessions(RefreshExpiresAt);
    END

    IF OBJECT_ID('dbo.TokenDenyList', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.TokenDenyList (
        Jti NVARCHAR(80) NOT NULL PRIMARY KEY,
        SessionId UNIQUEIDENTIFIER NULL,
        UserId INT NULL,
        ExpiresAt DATETIME2(0) NULL,
        Reason NVARCHAR(300) NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_TokenDenyList_CreatedAt DEFAULT SYSUTCDATETIME()
      );
      CREATE INDEX IX_TokenDenyList_ExpiresAt ON dbo.TokenDenyList(ExpiresAt);
    END

    IF OBJECT_ID('dbo.ClientHeartbeats', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.ClientHeartbeats (
        HeartbeatId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UserId INT NOT NULL,
        Username NVARCHAR(100) NOT NULL,
        ClientId NVARCHAR(120) NOT NULL,
        MachineName NVARCHAR(120) NULL,
        AppVersion NVARCHAR(40) NULL,
        AppType NVARCHAR(40) NOT NULL CONSTRAINT DF_ClientHeartbeats_AppType DEFAULT N'desktop-client',
        LastIp NVARCHAR(64) NULL,
        LastSeenAt DATETIME2(0) NOT NULL CONSTRAINT DF_ClientHeartbeats_LastSeenAt DEFAULT SYSUTCDATETIME()
      );
      CREATE UNIQUE INDEX UX_ClientHeartbeats_User_Client ON dbo.ClientHeartbeats(UserId, ClientId);
      CREATE INDEX IX_ClientHeartbeats_LastSeenAt ON dbo.ClientHeartbeats(LastSeenAt);
    END

    IF OBJECT_ID('dbo.MaintenanceWindows', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.MaintenanceWindows (
        WindowId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        WindowName NVARCHAR(120) NOT NULL,
        DaysOfWeek NVARCHAR(40) NOT NULL CONSTRAINT DF_MaintenanceWindows_Days DEFAULT N'0,1,2,3,4,5,6',
        StartMinute INT NOT NULL,
        EndMinute INT NOT NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_MaintenanceWindows_IsActive DEFAULT 1,
        BlockDownloads BIT NOT NULL CONSTRAINT DF_MaintenanceWindows_BlockDownloads DEFAULT 1,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_MaintenanceWindows_CreatedAt DEFAULT SYSUTCDATETIME()
      );
    END

    IF OBJECT_ID('dbo.Departments', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Departments (
        DepartmentId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        DepartmentCode NVARCHAR(50) NOT NULL UNIQUE,
        DepartmentName NVARCHAR(120) NOT NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_Departments_IsActive DEFAULT 1,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Departments_CreatedAt DEFAULT SYSUTCDATETIME()
      );
    END

    IF OBJECT_ID('dbo.UserDepartments', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.UserDepartments (
        UserId INT NOT NULL,
        DepartmentId INT NOT NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserDepartments_CreatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_UserDepartments PRIMARY KEY (UserId, DepartmentId),
        CONSTRAINT FK_UserDepartments_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId),
        CONSTRAINT FK_UserDepartments_Departments FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(DepartmentId)
      );
    END

    IF OBJECT_ID('dbo.DepartmentSoftwarePolicies', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.DepartmentSoftwarePolicies (
        DepartmentId INT NOT NULL,
        SoftwareId NVARCHAR(100) NOT NULL,
        CanView BIT NOT NULL CONSTRAINT DF_DepartmentSoftwarePolicies_CanView DEFAULT 1,
        CanDownload BIT NOT NULL CONSTRAINT DF_DepartmentSoftwarePolicies_CanDownload DEFAULT 1,
        MaxDownloadsPerDay INT NULL,
        RequiresApproval BIT NOT NULL CONSTRAINT DF_DepartmentSoftwarePolicies_RequiresApproval DEFAULT 0,
        UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_DepartmentSoftwarePolicies_UpdatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_DepartmentSoftwarePolicies PRIMARY KEY (DepartmentId, SoftwareId),
        CONSTRAINT FK_DepartmentSoftwarePolicies_Departments FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(DepartmentId)
      );
    END

    IF OBJECT_ID('dbo.PermissionAuditLogs', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.PermissionAuditLogs (
        AuditId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ActorUserId INT NULL,
        ActorName NVARCHAR(100) NULL,
        TargetUserId INT NOT NULL,
        SoftwareId NVARCHAR(100) NOT NULL,
        OldCanView BIT NULL,
        NewCanView BIT NULL,
        OldCanDownload BIT NULL,
        NewCanDownload BIT NULL,
        OldMaxDownloadsPerDay INT NULL,
        NewMaxDownloadsPerDay INT NULL,
        ChangeNote NVARCHAR(300) NULL,
        ChangedAt DATETIME2(0) NOT NULL CONSTRAINT DF_PermissionAuditLogs_ChangedAt DEFAULT SYSUTCDATETIME()
      );
      CREATE INDEX IX_PermissionAuditLogs_TargetUser_ChangedAt ON dbo.PermissionAuditLogs(TargetUserId, ChangedAt);
    END

    IF OBJECT_ID('dbo.DownloadShareLinks', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.DownloadShareLinks (
        ShareId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        TokenHash NVARCHAR(64) NOT NULL UNIQUE,
        TokenHint NVARCHAR(16) NULL,
        SoftwareId NVARCHAR(100) NOT NULL,
        FilePath NVARCHAR(500) NOT NULL,
        FileName NVARCHAR(260) NOT NULL,
        MaxDownloads INT NOT NULL CONSTRAINT DF_DownloadShareLinks_MaxDownloads DEFAULT 1,
        UsedCount INT NOT NULL CONSTRAINT DF_DownloadShareLinks_UsedCount DEFAULT 0,
        ExpiresAt DATETIME2(0) NOT NULL,
        IsRevoked BIT NOT NULL CONSTRAINT DF_DownloadShareLinks_IsRevoked DEFAULT 0,
        RevokedAt DATETIME2(0) NULL,
        RevokedReason NVARCHAR(300) NULL,
        CreatedByUserId INT NULL,
        CreatedByName NVARCHAR(100) NULL,
        Note NVARCHAR(300) NULL,
        LastUsedAt DATETIME2(0) NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_DownloadShareLinks_CreatedAt DEFAULT SYSUTCDATETIME()
      );
      CREATE INDEX IX_DownloadShareLinks_ExpiresAt ON dbo.DownloadShareLinks(ExpiresAt);
      CREATE INDEX IX_DownloadShareLinks_SoftwareId ON dbo.DownloadShareLinks(SoftwareId);
    END

    IF OBJECT_ID('dbo.DownloadShareLinkEvents', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.DownloadShareLinkEvents (
        EventId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ShareId BIGINT NULL,
        TokenHash NVARCHAR(64) NULL,
        SoftwareId NVARCHAR(100) NULL,
        FileName NVARCHAR(260) NULL,
        IsAllowed BIT NOT NULL,
        Reason NVARCHAR(300) NULL,
        ClientIp NVARCHAR(64) NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_DownloadShareLinkEvents_CreatedAt DEFAULT SYSUTCDATETIME()
      );
      CREATE INDEX IX_DownloadShareLinkEvents_ShareId_CreatedAt ON dbo.DownloadShareLinkEvents(ShareId, CreatedAt DESC);
    END
  `);
}

async function recordDownloadEvent(user, softwareId, fileName, isAllowed, reason, clientIp) {
  const pool = await getPool();
  await pool.request()
    .input('userId', sql.Int, user?.userId || null)
    .input('username', sql.NVarChar(100), user?.username || null)
    .input('softwareId', sql.NVarChar(100), softwareId)
    .input('fileName', sql.NVarChar(260), fileName || null)
    .input('isAllowed', sql.Bit, isAllowed ? 1 : 0)
    .input('reason', sql.NVarChar(300), reason || null)
    .input('clientIp', sql.NVarChar(64), clientIp || null)
    .query(`
      INSERT INTO DownloadEvents(UserId, Username, SoftwareId, FileName, IsAllowed, Reason, ClientIp)
      VALUES (@userId, @username, @softwareId, @fileName, @isAllowed, @reason, @clientIp)
    `);
}

async function getPermissionsForUser(userId) {
  const pool = await getPool();
  const result = await pool.request()
    .input('userId', sql.Int, userId)
    .query(`
      SELECT SoftwareId, CanView, CanDownload, MaxDownloadsPerDay
      FROM UserSoftwarePermissions
      WHERE UserId = @userId
    `);

  return result.recordset;
}

async function getPermissionForUserSoftware(userId, softwareId) {
  const pool = await getPool();
  const result = await pool.request()
    .input('userId', sql.Int, userId)
    .input('softwareId', sql.NVarChar(100), softwareId)
    .query(`
      SELECT TOP 1 SoftwareId, CanView, CanDownload, MaxDownloadsPerDay
      FROM UserSoftwarePermissions
      WHERE UserId = @userId AND SoftwareId = @softwareId
    `);

  return result.recordset[0] || null;
}

async function countDownloadsLast24Hours(softwareId, userId = null) {
  const pool = await getPool();
  const request = pool.request()
    .input('softwareId', sql.NVarChar(100), softwareId);

  let query = `
    SELECT COUNT(1) AS Total
    FROM DownloadEvents
    WHERE SoftwareId = @softwareId
      AND IsAllowed = 1
      AND CreatedAt >= DATEADD(HOUR, -24, SYSUTCDATETIME())
  `;

  if (userId) {
    request.input('userId', sql.Int, userId);
    query += ' AND UserId = @userId';
  }

  const result = await request.query(query);
  return Number(result.recordset[0]?.Total || 0);
}

async function getDepartmentPolicyAggregate(userId, softwareId) {
  const pool = await getPool();
  const result = await pool.request()
    .input('userId', sql.Int, userId)
    .input('softwareId', sql.NVarChar(100), softwareId)
    .query(`
      SELECT
        MAX(CASE WHEN p.CanView = 1 THEN 1 ELSE 0 END) AS AnyView,
        MAX(CASE WHEN p.CanDownload = 1 THEN 1 ELSE 0 END) AS AnyDownload,
        MIN(CASE WHEN p.MaxDownloadsPerDay IS NOT NULL AND p.MaxDownloadsPerDay > 0 THEN p.MaxDownloadsPerDay END) AS MinLimit,
        MAX(CASE WHEN p.RequiresApproval = 1 THEN 1 ELSE 0 END) AS RequiresApproval
      FROM UserDepartments ud
      JOIN Departments d ON d.DepartmentId = ud.DepartmentId AND d.IsActive = 1
      JOIN DepartmentSoftwarePolicies p ON p.DepartmentId = ud.DepartmentId
      WHERE ud.UserId = @userId AND p.SoftwareId = @softwareId
    `);

  const row = result.recordset[0] || {};
  const hasPolicy = row.AnyView !== null || row.AnyDownload !== null || row.MinLimit !== null || row.RequiresApproval !== null;
  if (!hasPolicy) return null;
  return {
    anyView: Boolean(row.AnyView),
    anyDownload: Boolean(row.AnyDownload),
    minLimit: toInt(row.MinLimit, 0),
    requiresApproval: Boolean(row.RequiresApproval)
  };
}

async function getActiveMaintenanceWindows() {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT WindowId, WindowName, DaysOfWeek, StartMinute, EndMinute, IsActive, BlockDownloads
    FROM MaintenanceWindows
    WHERE IsActive = 1 AND BlockDownloads = 1
  `);
  return result.recordset;
}

function isWithinWindow(windowDef, currentDay, currentMinute) {
  const days = String(windowDef.DaysOfWeek || '')
    .split(',')
    .map((x) => Number(String(x).trim()))
    .filter((x) => Number.isInteger(x) && x >= 0 && x <= 6);
  if (!days.includes(currentDay)) return false;

  const start = toInt(windowDef.StartMinute, 0);
  const end = toInt(windowDef.EndMinute, 0);
  if (start === end) return true;
  if (start < end) return currentMinute >= start && currentMinute < end;
  return currentMinute >= start || currentMinute < end;
}

async function getMatchedMaintenanceWindow() {
  const windows = await getActiveMaintenanceWindows();
  if (!windows.length) return null;
  const now = getServerLocalDayMinute();
  return windows.find((w) => isWithinWindow(w, now.day, now.minute)) || null;
}

async function findValidApprovedRequest(userId, softwareId) {
  const pool = await getPool();
  const result = await pool.request()
    .input('userId', sql.Int, userId)
    .input('softwareId', sql.NVarChar(100), softwareId)
    .query(`
      SELECT TOP 1 RequestId
      FROM DownloadRequests
      WHERE UserId = @userId
        AND SoftwareId = @softwareId
        AND Status = N'APPROVED'
        AND (ExpiresAt IS NULL OR ExpiresAt >= SYSUTCDATETIME())
      ORDER BY ReviewedAt DESC, RequestedAt DESC
    `);
  return result.recordset[0] || null;
}

async function ensurePendingDownloadRequest(user, softwareId, fileName, clientIp) {
  const pool = await getPool();
  const exists = await pool.request()
    .input('userId', sql.Int, user.userId)
    .input('softwareId', sql.NVarChar(100), softwareId)
    .query(`
      SELECT TOP 1 RequestId
      FROM DownloadRequests
      WHERE UserId = @userId
        AND SoftwareId = @softwareId
        AND Status = N'PENDING'
        AND RequestedAt >= DATEADD(HOUR, -24, SYSUTCDATETIME())
      ORDER BY RequestedAt DESC
    `);

  if (exists.recordset[0]) {
    return { requestId: Number(exists.recordset[0].RequestId), created: false };
  }

  const inserted = await pool.request()
    .input('userId', sql.Int, user.userId)
    .input('username', sql.NVarChar(100), user.username)
    .input('softwareId', sql.NVarChar(100), softwareId)
    .input('fileName', sql.NVarChar(260), fileName || null)
    .input('reviewNote', sql.NVarChar(300), `auto-created from download attempt ip=${clientIp}`)
    .query(`
      INSERT INTO DownloadRequests(UserId, Username, SoftwareId, FileName, Status, ReviewNote)
      OUTPUT inserted.RequestId
      VALUES (@userId, @username, @softwareId, @fileName, N'PENDING', @reviewNote)
    `);

  return { requestId: Number(inserted.recordset[0].RequestId), created: true };
}

async function listDownloadRequests(status) {
  const pool = await getPool();
  const request = pool.request();
  let query = `
    SELECT TOP 300 RequestId, UserId, Username, SoftwareId, FileName, Status, RequestedAt, ReviewedAt, ReviewedBy, ReviewNote, ExpiresAt
    FROM DownloadRequests
  `;
  if (status) {
    request.input('status', sql.NVarChar(20), status.toUpperCase());
    query += ' WHERE Status = @status';
  }
  query += ' ORDER BY RequestedAt DESC';
  const result = await request.query(query);
  return result.recordset;
}

async function updateDownloadRequestStatus(requestId, status, reviewedBy, note, expiresMinutes = 60) {
  const pool = await getPool();
  const normalized = String(status || '').toUpperCase();
  const expiry = normalized === 'APPROVED' ? toInt(expiresMinutes, 60) : 0;
  const result = await pool.request()
    .input('requestId', sql.BigInt, requestId)
    .input('status', sql.NVarChar(20), normalized)
    .input('reviewedBy', sql.NVarChar(100), reviewedBy || 'admin')
    .input('note', sql.NVarChar(300), note || null)
    .input('expiry', sql.Int, expiry)
    .query(`
      UPDATE DownloadRequests
      SET Status = @status,
          ReviewedAt = SYSUTCDATETIME(),
          ReviewedBy = @reviewedBy,
          ReviewNote = @note,
          ExpiresAt = CASE WHEN @status = N'APPROVED' THEN DATEADD(MINUTE, @expiry, SYSUTCDATETIME()) ELSE NULL END
      WHERE RequestId = @requestId
      AND Status = N'PENDING';
      SELECT @@ROWCOUNT AS Affected;
    `);
  return Number(result.recordset[0]?.Affected || 0);
}

async function listDepartments() {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT DepartmentId, DepartmentCode, DepartmentName, IsActive
    FROM Departments
    ORDER BY DepartmentName
  `);
  return result.recordset;
}

async function createDepartment(code, name) {
  const pool = await getPool();
  await pool.request()
    .input('code', sql.NVarChar(50), code)
    .input('name', sql.NVarChar(120), name)
    .query(`
      INSERT INTO Departments(DepartmentCode, DepartmentName, IsActive)
      VALUES(@code, @name, 1)
    `);
}

async function listUserDepartments(userId) {
  const pool = await getPool();
  const result = await pool.request()
    .input('userId', sql.Int, userId)
    .query(`
      SELECT d.DepartmentId, d.DepartmentCode, d.DepartmentName
      FROM UserDepartments ud
      JOIN Departments d ON d.DepartmentId = ud.DepartmentId
      WHERE ud.UserId = @userId
      ORDER BY d.DepartmentName
    `);
  return result.recordset;
}

async function replaceUserDepartments(userId, departmentIds) {
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    await tx.request().input('userId', sql.Int, userId).query('DELETE FROM UserDepartments WHERE UserId = @userId');
    for (const depId of departmentIds) {
      await tx.request()
        .input('userId', sql.Int, userId)
        .input('departmentId', sql.Int, depId)
        .query('INSERT INTO UserDepartments(UserId, DepartmentId) VALUES(@userId, @departmentId)');
    }
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

async function replaceDepartmentPolicies(departmentId, policies) {
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    await tx.request()
      .input('departmentId', sql.Int, departmentId)
      .query('DELETE FROM DepartmentSoftwarePolicies WHERE DepartmentId = @departmentId');
    for (const policy of policies) {
      await tx.request()
        .input('departmentId', sql.Int, departmentId)
        .input('softwareId', sql.NVarChar(100), policy.softwareId)
        .input('canView', sql.Bit, policy.canView ? 1 : 0)
        .input('canDownload', sql.Bit, policy.canDownload ? 1 : 0)
        .input('maxDownloadsPerDay', sql.Int, policy.maxDownloadsPerDay > 0 ? policy.maxDownloadsPerDay : null)
        .input('requiresApproval', sql.Bit, policy.requiresApproval ? 1 : 0)
        .query(`
          INSERT INTO DepartmentSoftwarePolicies(DepartmentId, SoftwareId, CanView, CanDownload, MaxDownloadsPerDay, RequiresApproval)
          VALUES(@departmentId, @softwareId, @canView, @canDownload, @maxDownloadsPerDay, @requiresApproval)
        `);
    }
    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

async function listMaintenanceWindows() {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT WindowId, WindowName, DaysOfWeek, StartMinute, EndMinute, IsActive, BlockDownloads
    FROM MaintenanceWindows
    ORDER BY WindowId DESC
  `);
  return result.recordset;
}

async function createMaintenanceWindow(windowName, daysOfWeek, startMinute, endMinute) {
  const pool = await getPool();
  await pool.request()
    .input('windowName', sql.NVarChar(120), windowName)
    .input('daysOfWeek', sql.NVarChar(40), daysOfWeek)
    .input('startMinute', sql.Int, startMinute)
    .input('endMinute', sql.Int, endMinute)
    .query(`
      INSERT INTO MaintenanceWindows(WindowName, DaysOfWeek, StartMinute, EndMinute, IsActive, BlockDownloads)
      VALUES(@windowName, @daysOfWeek, @startMinute, @endMinute, 1, 1)
    `);
}

function mapSoftwareWithToken(items, req, token) {
  const baseUrl = getBaseUrl(req);
  return items.map((item) => {
    const normalizedItem = {
      ...item,
      category: normalizeCategoryText(item.category, item.id)
    };
    const resolved = withDownloadUrl(normalizedItem, baseUrl);
    if (!resolved.download_url || !resolved.download_url.startsWith(baseUrl) || !token) {
      return resolved;
    }

    const sep = resolved.download_url.includes('?') ? '&' : '?';
    return {
      ...resolved,
      download_url: `${resolved.download_url}${sep}token=${encodeURIComponent(token)}`
    };
  });
}

async function filterSoftwareByPermission(items, user) {
  if (user.role === 'ADMIN') return items;

  const [permissions, depPoliciesResult] = await Promise.all([
    getPermissionsForUser(user.userId),
    getPool().then((pool) => pool.request()
      .input('userId', sql.Int, user.userId)
      .query(`
        SELECT DISTINCT p.SoftwareId
        FROM UserDepartments ud
        JOIN Departments d ON d.DepartmentId = ud.DepartmentId AND d.IsActive = 1
        JOIN DepartmentSoftwarePolicies p ON p.DepartmentId = ud.DepartmentId
        WHERE ud.UserId = @userId
          AND p.CanView = 1
      `))
  ]);
  const viewSet = new Set();
  permissions
    .filter((p) => p.CanView)
    .forEach((p) => viewSet.add(String(p.SoftwareId)));
  (depPoliciesResult.recordset || [])
    .forEach((row) => viewSet.add(String(row.SoftwareId)));

  return items.filter((item) => viewSet.has(item.id));
}

async function evaluateDownloadAccess(software, user, clientIp, fileNameForLog = '') {
  if (!software) {
    return { ok: false, status: 404, error: 'software not found' };
  }

  const maintenanceWindow = await getMatchedMaintenanceWindow();
  if (maintenanceWindow && user.role !== 'ADMIN') {
    await recordDownloadEvent(user, software.id, fileNameForLog, false, `blocked by maintenance window ${maintenanceWindow.WindowName}`, clientIp);
    return { ok: false, status: 503, error: `downloads are blocked in maintenance window: ${maintenanceWindow.WindowName}` };
  }

  if (user.role === 'ADMIN') {
    return { ok: true };
  }

  const permission = await getPermissionForUserSoftware(user.userId, software.id);
  const departmentPolicy = await getDepartmentPolicyAggregate(user.userId, software.id);
  const canDownload = Boolean(permission?.CanDownload) || Boolean(departmentPolicy?.anyDownload);
  if (!canDownload) {
    await recordDownloadEvent(user, software.id, fileNameForLog, false, 'no permission', clientIp);
    return { ok: false, status: 403, error: 'no permission to download this software' };
  }

  const softwareDailyLimit = toInt(software.download_limit_per_day, 0);
  const defaultUserLimit = toInt(software.per_user_daily_limit, 0);
  const overrideUserLimit = toInt(permission?.MaxDownloadsPerDay, 0);
  const departmentUserLimit = toInt(departmentPolicy?.minLimit, 0);
  const effectiveUserLimit = firstPositive([overrideUserLimit, departmentUserLimit, defaultUserLimit]);

  if (softwareDailyLimit > 0) {
    const softwareCount = await countDownloadsLast24Hours(software.id);
    if (softwareCount >= softwareDailyLimit) {
      await recordDownloadEvent(user, software.id, fileNameForLog, false, 'software daily limit exceeded', clientIp);
      return { ok: false, status: 429, error: 'software daily download limit exceeded' };
    }
  }

  if (effectiveUserLimit > 0) {
    const userCount = await countDownloadsLast24Hours(software.id, user.userId);
    if (userCount >= effectiveUserLimit) {
      await recordDownloadEvent(user, software.id, fileNameForLog, false, 'user daily limit exceeded', clientIp);
      return { ok: false, status: 429, error: 'user daily download limit exceeded' };
    }
  }

  const requiresApproval = Boolean(software.requires_approval) || Boolean(departmentPolicy?.requiresApproval);
  if (requiresApproval) {
    const approved = await findValidApprovedRequest(user.userId, software.id);
    if (!approved) {
      const pending = await ensurePendingDownloadRequest(user, software.id, fileNameForLog, clientIp);
      await recordDownloadEvent(user, software.id, fileNameForLog, false, 'download request pending approval', clientIp);
      return {
        ok: false,
        status: 403,
        error: 'download needs approval',
        request_required: true,
        request_id: pending.requestId
      };
    }
  }

  return { ok: true };
}

function sha256Hex(input) {
  return crypto.createHash('sha256').update(String(input || ''), 'utf8').digest('hex');
}

function buildShareToken() {
  return crypto.randomBytes(24).toString('hex');
}

function getSoftwareById(softwareId) {
  const list = readJsonArray(DATA_FILE);
  return list.find((s) => String(s.id || '').trim() === String(softwareId || '').trim()) || null;
}

function resolveSoftwareLocalFile(software) {
  if (!software) {
    throw new Error('software not found');
  }
  if (String(software.storage_provider || 'local').toLowerCase() !== 'local') {
    throw new Error('share link only supports local storage');
  }

  let relPath = String(software.storage_path || '').trim().replace(/\\/g, '/');
  const fileName = String(software.file_name || '').trim();
  if (!relPath) {
    if (!fileName) {
      throw new Error('software storage_path/file_name is empty');
    }
    relPath = fileName;
  }
  if (relPath.toLowerCase().startsWith('installers/')) {
    relPath = relPath.slice('installers/'.length);
  }
  relPath = normalizeRelativePath(relPath);
  const full = resolveInsideInstallers(relPath).fullPath;
  if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
    if (!fileName) {
      throw new Error('storage_path is folder but file_name is empty');
    }
    relPath = normalizeRelativePath(`${relPath}/${fileName}`);
  } else if (!path.extname(relPath) && fileName) {
    relPath = normalizeRelativePath(`${relPath}/${fileName}`);
  }
  const fullPath = resolveInsideInstallers(relPath).fullPath;
  return {
    filePath: relPath,
    fileName: path.basename(relPath),
    fullPath
  };
}

async function createDownloadShareLink({
  softwareId,
  expiresMinutes = 120,
  maxDownloads = 1,
  note = '',
  createdByUserId = null,
  createdByName = 'admin'
}) {
  const software = getSoftwareById(softwareId);
  if (!software) {
    throw new Error('software not found');
  }

  const localFile = resolveSoftwareLocalFile(software);
  if (!fs.existsSync(localFile.fullPath)) {
    throw new Error(`file not found on server: ${localFile.filePath}`);
  }

  const ttl = Math.max(1, Math.min(60 * 24 * 30, toInt(expiresMinutes, 120)));
  const max = Math.max(1, Math.min(1000, toInt(maxDownloads, 1)));
  const token = buildShareToken();
  const tokenHash = sha256Hex(token);
  const tokenHint = token.slice(0, 12);
  const pool = await getPool();
  const result = await pool.request()
    .input('tokenHash', sql.NVarChar(64), tokenHash)
    .input('tokenHint', sql.NVarChar(16), tokenHint)
    .input('softwareId', sql.NVarChar(100), String(software.id))
    .input('filePath', sql.NVarChar(500), localFile.filePath)
    .input('fileName', sql.NVarChar(260), localFile.fileName)
    .input('maxDownloads', sql.Int, max)
    .input('expiresMinutes', sql.Int, ttl)
    .input('createdByUserId', sql.Int, createdByUserId || null)
    .input('createdByName', sql.NVarChar(100), createdByName || 'admin')
    .input('note', sql.NVarChar(300), String(note || '').trim() || null)
    .query(`
      INSERT INTO DownloadShareLinks
      (
        TokenHash, TokenHint, SoftwareId, FilePath, FileName,
        MaxDownloads, UsedCount, ExpiresAt, IsRevoked,
        CreatedByUserId, CreatedByName, Note
      )
      OUTPUT INSERTED.ShareId, INSERTED.SoftwareId, INSERTED.FilePath, INSERTED.FileName,
             INSERTED.MaxDownloads, INSERTED.UsedCount, INSERTED.ExpiresAt,
             INSERTED.IsRevoked, INSERTED.CreatedByUserId, INSERTED.CreatedByName,
             INSERTED.Note, INSERTED.CreatedAt, INSERTED.TokenHint
      VALUES
      (
        @tokenHash, @tokenHint, @softwareId, @filePath, @fileName,
        @maxDownloads, 0, DATEADD(MINUTE, @expiresMinutes, SYSUTCDATETIME()), 0,
        @createdByUserId, @createdByName, @note
      )
    `);

  const row = result.recordset[0] || {};
  return { ...row, token };
}

async function listDownloadShareLinks({ status = 'active', top = 200 } = {}) {
  const pool = await getPool();
  const topN = Math.max(1, Math.min(1000, toInt(top, 200)));
  const normalized = String(status || 'active').trim().toLowerCase();
  let where = '';
  if (normalized === 'active') {
    where = `WHERE IsRevoked = 0 AND ExpiresAt > SYSUTCDATETIME() AND UsedCount < MaxDownloads`;
  } else if (normalized === 'expired') {
    where = `WHERE IsRevoked = 0 AND (ExpiresAt <= SYSUTCDATETIME() OR UsedCount >= MaxDownloads)`;
  } else if (normalized === 'revoked') {
    where = `WHERE IsRevoked = 1`;
  }
  const result = await pool.request()
    .input('topN', sql.Int, topN)
    .query(`
      SELECT TOP (@topN)
        ShareId, TokenHint, SoftwareId, FilePath, FileName, MaxDownloads, UsedCount,
        ExpiresAt, IsRevoked, RevokedAt, RevokedReason,
        CreatedByUserId, CreatedByName, Note, LastUsedAt, CreatedAt,
        DATEDIFF(SECOND, SYSUTCDATETIME(), ExpiresAt) AS RemainingSeconds
      FROM DownloadShareLinks
      ${where}
      ORDER BY ShareId DESC
    `);
  return result.recordset;
}

async function revokeDownloadShareLink(shareId, reason = 'revoked-by-admin') {
  const pool = await getPool();
  const result = await pool.request()
    .input('shareId', sql.BigInt, shareId)
    .input('reason', sql.NVarChar(300), String(reason || '').trim() || 'revoked-by-admin')
    .query(`
      UPDATE DownloadShareLinks
      SET IsRevoked = 1,
          RevokedAt = SYSUTCDATETIME(),
          RevokedReason = @reason
      WHERE ShareId = @shareId
        AND IsRevoked = 0
    `);
  return Number(result.rowsAffected[0] || 0) > 0;
}

async function logShareLinkEvent({
  shareId = null,
  tokenHash = null,
  softwareId = null,
  fileName = null,
  isAllowed = false,
  reason = null,
  clientIp = null
}) {
  const pool = await getPool();
  await pool.request()
    .input('shareId', sql.BigInt, shareId || null)
    .input('tokenHash', sql.NVarChar(64), tokenHash || null)
    .input('softwareId', sql.NVarChar(100), softwareId || null)
    .input('fileName', sql.NVarChar(260), fileName || null)
    .input('isAllowed', sql.Bit, isAllowed ? 1 : 0)
    .input('reason', sql.NVarChar(300), reason || null)
    .input('clientIp', sql.NVarChar(64), clientIp || null)
    .query(`
      INSERT INTO DownloadShareLinkEvents(ShareId, TokenHash, SoftwareId, FileName, IsAllowed, Reason, ClientIp)
      VALUES(@shareId, @tokenHash, @softwareId, @fileName, @isAllowed, @reason, @clientIp)
    `);
}

async function resolveShareDownloadByToken(rawToken, clientIp = '') {
  const token = String(rawToken || '').trim();
  if (!token) {
    return { ok: false, status: 400, error: 'token is required' };
  }
  const tokenHash = sha256Hex(token);
  const pool = await getPool();
  const result = await pool.request()
    .input('tokenHash', sql.NVarChar(64), tokenHash)
    .query(`
      SELECT TOP 1 *
      FROM DownloadShareLinks
      WHERE TokenHash = @tokenHash
    `);
  const share = result.recordset[0];
  if (!share) {
    await logShareLinkEvent({ tokenHash, isAllowed: false, reason: 'token not found', clientIp });
    return { ok: false, status: 404, error: 'share link not found' };
  }
  if (share.IsRevoked) {
    await logShareLinkEvent({ shareId: share.ShareId, tokenHash, softwareId: share.SoftwareId, fileName: share.FileName, isAllowed: false, reason: 'share revoked', clientIp });
    return { ok: false, status: 403, error: 'share link revoked' };
  }
  if (new Date(share.ExpiresAt).getTime() <= Date.now()) {
    await logShareLinkEvent({ shareId: share.ShareId, tokenHash, softwareId: share.SoftwareId, fileName: share.FileName, isAllowed: false, reason: 'share expired', clientIp });
    return { ok: false, status: 410, error: 'share link expired' };
  }
  if (Number(share.UsedCount || 0) >= Number(share.MaxDownloads || 0)) {
    await logShareLinkEvent({ shareId: share.ShareId, tokenHash, softwareId: share.SoftwareId, fileName: share.FileName, isAllowed: false, reason: 'share max downloads reached', clientIp });
    return { ok: false, status: 410, error: 'share link max downloads reached' };
  }

  const relPath = normalizeRelativePath(String(share.FilePath || '').trim());
  const fullPath = resolveInsideInstallers(relPath).fullPath;
  if (!fs.existsSync(fullPath)) {
    await logShareLinkEvent({ shareId: share.ShareId, tokenHash, softwareId: share.SoftwareId, fileName: share.FileName, isAllowed: false, reason: 'file not found', clientIp });
    return { ok: false, status: 404, error: 'file not found on server' };
  }

  await pool.request()
    .input('shareId', sql.BigInt, share.ShareId)
    .query(`
      UPDATE DownloadShareLinks
      SET UsedCount = UsedCount + 1,
          LastUsedAt = SYSUTCDATETIME()
      WHERE ShareId = @shareId
    `);
  await logShareLinkEvent({ shareId: share.ShareId, tokenHash, softwareId: share.SoftwareId, fileName: share.FileName, isAllowed: true, reason: 'allowed', clientIp });
  return {
    ok: true,
    shareId: share.ShareId,
    softwareId: String(share.SoftwareId || ''),
    fileName: String(share.FileName || path.basename(relPath)),
    fullPath
  };
}

async function listRoles() {
  const pool = await getPool();
  const result = await pool.request().query('SELECT RoleId, RoleCode, RoleName FROM Roles ORDER BY RoleCode');
  return result.recordset;
}

async function listUsers() {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT u.UserId, u.Username, u.FullName, u.AvatarUrl, u.AvatarPosX, u.AvatarPosY, u.AvatarZoom, u.IsActive, u.LastLoginAt,
           r.RoleCode, r.RoleName,
           ISNULL(dep.DepartmentCount, 0) AS DepartmentCount
    FROM Users u
    JOIN Roles r ON r.RoleId = u.RoleId
    LEFT JOIN (
      SELECT ud.UserId, COUNT(1) AS DepartmentCount
      FROM UserDepartments ud
      GROUP BY ud.UserId
    ) dep ON dep.UserId = u.UserId
    ORDER BY u.Username
  `);
  return result.recordset;
}

async function createUser({ username, password, fullName, avatarUrl, avatarPosX, avatarPosY, avatarZoom, roleCode, isActive }) {
  const pool = await getPool();

  const roleResult = await pool.request()
    .input('roleCode', sql.NVarChar(50), roleCode)
    .query('SELECT TOP 1 RoleId FROM Roles WHERE RoleCode = @roleCode');

  const role = roleResult.recordset[0];
  if (!role) {
    throw new Error('Role không hợp lệ');
  }

  const hash = await bcrypt.hash(password, 10);
  await pool.request()
    .input('username', sql.NVarChar(100), username)
    .input('passwordHash', sql.NVarChar(255), hash)
    .input('fullName', sql.NVarChar(150), fullName || null)
    .input('avatarUrl', sql.NVarChar(500), avatarUrl || null)
    .input('avatarPosX', sql.Int, Number.isFinite(Number(avatarPosX)) ? Number(avatarPosX) : 50)
    .input('avatarPosY', sql.Int, Number.isFinite(Number(avatarPosY)) ? Number(avatarPosY) : 50)
    .input('avatarZoom', sql.Decimal(4, 2), Number.isFinite(Number(avatarZoom)) ? Number(avatarZoom) : 1.35)
    .input('roleId', sql.Int, role.RoleId)
    .input('isActive', sql.Bit, isActive ? 1 : 0)
    .query(`
      INSERT INTO Users(Username, PasswordHash, FullName, AvatarUrl, AvatarPosX, AvatarPosY, AvatarZoom, RoleId, IsActive)
      VALUES(@username, @passwordHash, @fullName, @avatarUrl, @avatarPosX, @avatarPosY, @avatarZoom, @roleId, @isActive)
    `);
}

async function updateUser(userId, { fullName, avatarUrl, avatarPosX, avatarPosY, avatarZoom, roleCode, isActive, password }) {
  const pool = await getPool();

  const roleResult = await pool.request()
    .input('roleCode', sql.NVarChar(50), roleCode)
    .query('SELECT TOP 1 RoleId FROM Roles WHERE RoleCode = @roleCode');

  const role = roleResult.recordset[0];
  if (!role) {
    throw new Error('Role không hợp lệ');
  }

  await pool.request()
    .input('userId', sql.Int, userId)
    .input('fullName', sql.NVarChar(150), fullName || null)
    .input('avatarUrl', sql.NVarChar(500), avatarUrl || null)
    .input('avatarPosX', sql.Int, Number.isFinite(Number(avatarPosX)) ? Number(avatarPosX) : 50)
    .input('avatarPosY', sql.Int, Number.isFinite(Number(avatarPosY)) ? Number(avatarPosY) : 50)
    .input('avatarZoom', sql.Decimal(4, 2), Number.isFinite(Number(avatarZoom)) ? Number(avatarZoom) : 1.35)
    .input('roleId', sql.Int, role.RoleId)
    .input('isActive', sql.Bit, isActive ? 1 : 0)
    .query(`
      UPDATE Users
      SET FullName = @fullName,
          AvatarUrl = @avatarUrl,
          AvatarPosX = @avatarPosX,
          AvatarPosY = @avatarPosY,
          AvatarZoom = @avatarZoom,
          RoleId = @roleId,
          IsActive = @isActive
      WHERE UserId = @userId
    `);

  if (password) {
    const hash = await bcrypt.hash(password, 10);
    await pool.request()
      .input('userId', sql.Int, userId)
      .input('passwordHash', sql.NVarChar(255), hash)
      .query('UPDATE Users SET PasswordHash = @passwordHash WHERE UserId = @userId');
  }
}

async function deleteUser(userId, actor = {}) {
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();

  try {
    const userResult = await tx.request()
      .input('userId', sql.Int, userId)
      .query('SELECT TOP 1 UserId, Username FROM Users WHERE UserId = @userId');

    const targetUser = userResult.recordset[0];
    if (!targetUser) {
      throw new Error('Không tìm thấy người dùng cần xóa');
    }

    await tx.request()
      .input('userId', sql.Int, userId)
      .query('DELETE FROM UserSoftwarePermissions WHERE UserId = @userId');

    await tx.request()
      .input('userId', sql.Int, userId)
      .query(`
        IF OBJECT_ID('dbo.UserDepartments', 'U') IS NOT NULL
          DELETE FROM UserDepartments WHERE UserId = @userId;
      `);

    await tx.request()
      .input('userId', sql.Int, userId)
      .query(`
        IF OBJECT_ID('dbo.DownloadRequests', 'U') IS NOT NULL
          DELETE FROM DownloadRequests WHERE UserId = @userId;
      `);

    await tx.request()
      .input('userId', sql.Int, userId)
      .query(`
        IF OBJECT_ID('dbo.UserLoginAudits', 'U') IS NOT NULL
          DELETE FROM UserLoginAudits WHERE UserId = @userId;
      `);

    await tx.request()
      .input('userId', sql.Int, userId)
      .query(`
        IF OBJECT_ID('dbo.PermissionAuditLogs', 'U') IS NOT NULL
          DELETE FROM PermissionAuditLogs WHERE TargetUserId = @userId OR ActorUserId = @userId;
      `);

    const deleteUserResult = await tx.request()
      .input('userId', sql.Int, userId)
      .query('DELETE FROM Users WHERE UserId = @userId');

    if (!Number(deleteUserResult.rowsAffected?.[0] || 0)) {
      throw new Error('Xóa người dùng thất bại');
    }

    if (actor && (actor.userId || actor.username) && Number(actor.userId || 0) !== Number(userId)) {
      await tx.request()
        .input('actorUserId', sql.Int, Number(actor.userId || 0) || null)
        .input('actorName', sql.NVarChar(100), String(actor.username || actor.fullName || 'admin-ui'))
        .input('targetUserId', sql.Int, Number(userId))
        .input('softwareId', sql.NVarChar(100), '__USER_DELETE__')
        .input('targetUsername', sql.NVarChar(100), String(targetUser.Username || 'unknown'))
        .query(`
          IF OBJECT_ID('dbo.PermissionAuditLogs', 'U') IS NOT NULL
          BEGIN
            INSERT INTO PermissionAuditLogs(
              ActorUserId, ActorName, TargetUserId, SoftwareId,
              OldCanView, NewCanView, OldCanDownload, NewCanDownload,
              OldMaxDownloadsPerDay, NewMaxDownloadsPerDay, ChangeNote
            )
            VALUES (
              @actorUserId, @actorName, @targetUserId, @softwareId,
              NULL, NULL, NULL, NULL,
              NULL, NULL, N'delete user: ' + @targetUsername
            );
          END
        `);
    }

    await tx.commit();
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

async function replaceUserPermissions(userId, permissions, actor = {}) {
  const pool = await getPool();
  const oldRows = await getUserPermissions(userId);
  const oldMap = new Map(oldRows.map((r) => [String(r.SoftwareId), r]));
  const tx = new sql.Transaction(pool);
  await tx.begin();

  try {
    await tx.request()
      .input('userId', sql.Int, userId)
      .query('DELETE FROM UserSoftwarePermissions WHERE UserId = @userId');

    for (const item of permissions) {
      await tx.request()
        .input('userId', sql.Int, userId)
        .input('softwareId', sql.NVarChar(100), item.softwareId)
        .input('canView', sql.Bit, item.canView ? 1 : 0)
        .input('canDownload', sql.Bit, item.canDownload ? 1 : 0)
        .input('maxDownloadsPerDay', sql.Int, item.maxDownloadsPerDay > 0 ? item.maxDownloadsPerDay : null)
        .query(`
          INSERT INTO UserSoftwarePermissions(UserId, SoftwareId, CanView, CanDownload, MaxDownloadsPerDay)
          VALUES(@userId, @softwareId, @canView, @canDownload, @maxDownloadsPerDay)
        `);
    }

    await tx.commit();

    const newMap = new Map(permissions.map((p) => [String(p.softwareId), p]));
    const allSoftwareIds = new Set([...oldMap.keys(), ...newMap.keys()]);
    const changed = [];

    for (const softwareId of allSoftwareIds) {
      const oldValue = oldMap.get(softwareId);
      const newValue = newMap.get(softwareId);
      const oldCanView = oldValue ? Boolean(oldValue.CanView) : null;
      const newCanView = newValue ? Boolean(newValue.canView) : null;
      const oldCanDownload = oldValue ? Boolean(oldValue.CanDownload) : null;
      const newCanDownload = newValue ? Boolean(newValue.canDownload) : null;
      const oldMax = oldValue ? toInt(oldValue.MaxDownloadsPerDay, 0) : 0;
      const newMax = newValue ? toInt(newValue.maxDownloadsPerDay, 0) : 0;
      if (oldCanView !== newCanView || oldCanDownload !== newCanDownload || oldMax !== newMax) {
        changed.push({
          softwareId,
          oldCanView,
          newCanView,
          oldCanDownload,
          newCanDownload,
          oldMax,
          newMax
        });
      }
    }

    for (const row of changed) {
      await pool.request()
        .input('actorUserId', sql.Int, actor.userId || null)
        .input('actorName', sql.NVarChar(100), actor.actorName || actor.username || 'admin-ui')
        .input('targetUserId', sql.Int, userId)
        .input('softwareId', sql.NVarChar(100), row.softwareId)
        .input('oldCanView', sql.Bit, row.oldCanView === null ? null : (row.oldCanView ? 1 : 0))
        .input('newCanView', sql.Bit, row.newCanView === null ? null : (row.newCanView ? 1 : 0))
        .input('oldCanDownload', sql.Bit, row.oldCanDownload === null ? null : (row.oldCanDownload ? 1 : 0))
        .input('newCanDownload', sql.Bit, row.newCanDownload === null ? null : (row.newCanDownload ? 1 : 0))
        .input('oldMax', sql.Int, row.oldMax > 0 ? row.oldMax : null)
        .input('newMax', sql.Int, row.newMax > 0 ? row.newMax : null)
        .query(`
          INSERT INTO PermissionAuditLogs(
            ActorUserId, ActorName, TargetUserId, SoftwareId,
            OldCanView, NewCanView, OldCanDownload, NewCanDownload,
            OldMaxDownloadsPerDay, NewMaxDownloadsPerDay, ChangeNote
          )
          VALUES (
            @actorUserId, @actorName, @targetUserId, @softwareId,
            @oldCanView, @newCanView, @oldCanDownload, @newCanDownload,
            @oldMax, @newMax, N'update user permissions'
          )
        `);
    }
  } catch (error) {
    await tx.rollback();
    throw error;
  }
}

async function getUserPermissions(userId) {
  const pool = await getPool();
  const result = await pool.request()
    .input('userId', sql.Int, userId)
    .query(`
      SELECT SoftwareId, CanView, CanDownload, MaxDownloadsPerDay
      FROM UserSoftwarePermissions
      WHERE UserId = @userId
      ORDER BY SoftwareId
    `);

  return result.recordset;
}

async function getDownloadStats() {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT
      SUM(CASE WHEN IsAllowed = 1 AND CAST(CreatedAt AS DATE) = CAST(SYSUTCDATETIME() AS DATE) THEN 1 ELSE 0 END) AS AllowedToday,
      SUM(CASE WHEN IsAllowed = 0 AND CAST(CreatedAt AS DATE) = CAST(SYSUTCDATETIME() AS DATE) THEN 1 ELSE 0 END) AS DeniedToday,
      COUNT(1) AS TotalEvents
    FROM DownloadEvents
  `);

  return result.recordset[0] || { AllowedToday: 0, DeniedToday: 0, TotalEvents: 0 };
}

async function getSoftwareDownloadMetrics() {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT
      SoftwareId,
      SUM(CASE WHEN IsAllowed = 1 THEN 1 ELSE 0 END) AS TotalAllowed,
      SUM(CASE WHEN IsAllowed = 1 AND CAST(CreatedAt AS DATE) = CAST(SYSUTCDATETIME() AS DATE) THEN 1 ELSE 0 END) AS AllowedToday
    FROM DownloadEvents
    GROUP BY SoftwareId
  `);
  return result.recordset;
}

async function getLimitAlerts(threshold = 0.8) {
  const list = readJsonArray(DATA_FILE);
  const alerts = [];
  for (const item of list) {
    const softwareLimit = toInt(item.download_limit_per_day, 0);
    if (!softwareLimit) continue;
    const used = await countDownloadsLast24Hours(item.id);
    const ratio = used / softwareLimit;
    if (ratio >= threshold) {
      alerts.push({
        level: ratio >= 1 ? 'critical' : 'warning',
        softwareId: item.id,
        softwareName: item.name,
        used,
        limit: softwareLimit,
        ratio: Number(ratio.toFixed(2)),
        message: ratio >= 1
          ? `Vượt giới hạn tải/ngày (${used}/${softwareLimit})`
          : `Sắp vượt giới hạn tải/ngày (${used}/${softwareLimit})`
      });
    }
  }
  return alerts.sort((a, b) => b.ratio - a.ratio);
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'installer-server' });
});

registerAuthRoutes(app, {
  bcrypt,
  jwt,
  jwtSecret: JWT_SECRET,
  jwtExpiresIn: JWT_EXPIRES_IN,
  getClientIp,
  authenticateToken,
  authService,
  loginRateLimit
});

app.use('/api/admin', authenticateToken, requireAdmin);

app.post('/api/client/heartbeat', authenticateToken, async (req, res) => {
  try {
    await upsertClientHeartbeat(req.auth || {}, req.body || {}, getClientIp(req));
    res.json({
      ok: true,
      online_window_seconds: HEARTBEAT_ONLINE_WINDOW_SECONDS,
      ts: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

function listFilesInFolder(relativeFolder = '', recursive = false) {
  const { safeRelative, fullPath } = resolveInsideInstallers(relativeFolder);
  if (!fs.existsSync(fullPath)) return [];

  const output = [];
  const walk = (folderRel) => {
    const targetPath = resolveInsideInstallers(folderRel).fullPath;
    const entries = fs.readdirSync(targetPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const fileRel = normalizeRelativePath(path.posix.join(folderRel.replace(/\\/g, '/'), entry.name));
      const abs = resolveInsideInstallers(fileRel).fullPath;
      if (entry.isDirectory()) {
        if (recursive) walk(fileRel);
      } else {
        const stat = fs.statSync(abs);
        output.push({
          name: entry.name,
          relative_path: fileRel,
          folder: safeRelative || '',
          size_bytes: stat.size,
          modified_at: stat.mtime.toISOString()
        });
      }
    }
  };

  walk(safeRelative);
  return output;
}

function listFolders() {
  const rows = [{ path: '', name: '(root)', file_count: 0, total_size_bytes: 0 }];

  function walk(relativeDir = '') {
    const { fullPath } = resolveInsideInstallers(relativeDir);
    if (!fs.existsSync(fullPath)) return;
    const entries = fs.readdirSync(fullPath, { withFileTypes: true });
    let fileCount = 0;
    let totalSize = 0;

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const childRel = normalizeRelativePath(path.posix.join(relativeDir.replace(/\\/g, '/'), entry.name));
      const childAbs = resolveInsideInstallers(childRel).fullPath;
      if (entry.isDirectory()) {
        walk(childRel);
      } else {
        fileCount += 1;
        totalSize += fs.statSync(childAbs).size;
      }
    }

    rows.push({
      path: relativeDir,
      name: relativeDir ? path.basename(relativeDir) : '(root)',
      file_count: fileCount,
      total_size_bytes: totalSize
    });
  }

  walk('');
  return rows;
}

registerFileRoutes(app, {
  fs,
  resolveInsideInstallers,
  listFilesInFolder,
  listFolders
});

registerSoftwareRoutes(app, {
  fs,
  path,
  INSTALLERS_DIR,
  readJsonArray,
  writeJsonArray,
  DATA_FILE,
  withDownloadUrl,
  normalizeCategoryText,
  getBaseUrl,
  filterSoftwareByPermission,
  mapSoftwareWithToken,
  normalizeSoftware,
  scanInstallersAndMerge,
  upload,
  computeSha256,
  normalizeRelativePath,
  slugify,
  inferInstallType,
  defaultSilentCommand,
  authenticateToken,
  getSoftwareDownloadMetrics
});

// Admin APIs for user/permission/software version management.
app.get('/api/admin/roles', async (_req, res) => {
  try {
    res.json(await listRoles());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

registerUserAdminRoutes(app, {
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
});

app.get('/api/admin/departments', async (_req, res) => {
  try {
    res.json(await listDepartments());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/departments', async (req, res) => {
  try {
    const code = String(req.body?.departmentCode || '').trim();
    const name = String(req.body?.departmentName || '').trim();
    if (!code || !name) {
      res.status(400).json({ error: 'departmentCode/departmentName is required' });
      return;
    }
    await createDepartment(code, name);
    res.status(201).json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/users/:userId/departments', async (req, res) => {
  try {
    const userId = toInt(req.params.userId, 0);
    if (!userId) {
      res.status(400).json({ error: 'userId invalid' });
      return;
    }
    res.json(await listUserDepartments(userId));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/users/:userId/departments', async (req, res) => {
  try {
    const userId = toInt(req.params.userId, 0);
    if (!userId) {
      res.status(400).json({ error: 'userId invalid' });
      return;
    }
    const ids = Array.isArray(req.body?.departmentIds) ? req.body.departmentIds : [];
    const departmentIds = ids.map((x) => toInt(x, 0)).filter((x) => x > 0);
    await replaceUserDepartments(userId, departmentIds);
    res.json({ ok: true, count: departmentIds.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/departments/:departmentId/policies', async (req, res) => {
  try {
    const departmentId = toInt(req.params.departmentId, 0);
    if (!departmentId) {
      res.status(400).json({ error: 'departmentId invalid' });
      return;
    }
    const payload = Array.isArray(req.body?.policies) ? req.body.policies : [];
    const policies = payload
      .filter((p) => p && p.softwareId)
      .map((p) => ({
        softwareId: String(p.softwareId),
        canView: Boolean(p.canView),
        canDownload: Boolean(p.canDownload),
        maxDownloadsPerDay: toInt(p.maxDownloadsPerDay, 0),
        requiresApproval: Boolean(p.requiresApproval)
      }));
    await replaceDepartmentPolicies(departmentId, policies);
    res.json({ ok: true, count: policies.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/departments/:departmentId/policies', async (req, res) => {
  try {
    const departmentId = toInt(req.params.departmentId, 0);
    if (!departmentId) {
      res.status(400).json({ error: 'departmentId invalid' });
      return;
    }
    const pool = await getPool();
    const result = await pool.request()
      .input('departmentId', sql.Int, departmentId)
      .query(`
        SELECT SoftwareId, CanView, CanDownload, MaxDownloadsPerDay, RequiresApproval, UpdatedAt
        FROM DepartmentSoftwarePolicies
        WHERE DepartmentId = @departmentId
        ORDER BY SoftwareId
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/maintenance-windows', async (_req, res) => {
  try {
    res.json(await listMaintenanceWindows());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/maintenance-windows', async (req, res) => {
  try {
    const windowName = String(req.body?.windowName || '').trim();
    const days = String(req.body?.daysOfWeek || '0,1,2,3,4,5,6').trim();
    const startMinute = toInt(req.body?.startMinute, 0);
    const endMinute = toInt(req.body?.endMinute, 0);
    if (!windowName) {
      res.status(400).json({ error: 'windowName is required' });
      return;
    }
    await createMaintenanceWindow(windowName, days, startMinute, endMinute);
    res.status(201).json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/maintenance-windows/:windowId', async (req, res) => {
  try {
    const windowId = toInt(req.params.windowId, 0);
    if (!windowId) {
      res.status(400).json({ error: 'windowId invalid' });
      return;
    }
    const pool = await getPool();
    await pool.request()
      .input('windowId', sql.Int, windowId)
      .input('windowName', sql.NVarChar(120), String(req.body?.windowName || '').trim() || null)
      .input('daysOfWeek', sql.NVarChar(40), String(req.body?.daysOfWeek || '').trim() || null)
      .input('startMinute', sql.Int, req.body?.startMinute === undefined ? null : toInt(req.body.startMinute, 0))
      .input('endMinute', sql.Int, req.body?.endMinute === undefined ? null : toInt(req.body.endMinute, 0))
      .input('isActive', sql.Bit, req.body?.isActive === undefined ? null : (req.body.isActive ? 1 : 0))
      .input('blockDownloads', sql.Bit, req.body?.blockDownloads === undefined ? null : (req.body.blockDownloads ? 1 : 0))
      .query(`
        UPDATE MaintenanceWindows
        SET WindowName = COALESCE(@windowName, WindowName),
            DaysOfWeek = COALESCE(@daysOfWeek, DaysOfWeek),
            StartMinute = COALESCE(@startMinute, StartMinute),
            EndMinute = COALESCE(@endMinute, EndMinute),
            IsActive = COALESCE(@isActive, IsActive),
            BlockDownloads = COALESCE(@blockDownloads, BlockDownloads)
        WHERE WindowId = @windowId
      `);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/alerts/limits', async (req, res) => {
  try {
    const threshold = Number(req.query.threshold || 0.8);
    const safe = Number.isFinite(threshold) ? Math.max(0.1, Math.min(1, threshold)) : 0.8;
    res.json(await getLimitAlerts(safe));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/audit/permissions', async (req, res) => {
  try {
    const topN = toInt(req.query.top, 100);
    const pool = await getPool();
    const result = await pool.request()
      .input('topN', sql.Int, Math.min(topN, 500))
      .query(`
        SELECT TOP (@topN)
          AuditId, ActorUserId, ActorName, TargetUserId, SoftwareId,
          OldCanView, NewCanView, OldCanDownload, NewCanDownload,
          OldMaxDownloadsPerDay, NewMaxDownloadsPerDay, ChangeNote, ChangedAt
        FROM PermissionAuditLogs
        ORDER BY ChangedAt DESC
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/stats', async (_req, res) => {
  try {
    const list = readJsonArray(DATA_FILE);
    const files = listFilesInFolder('', true);
    const users = await listUsers();
    const dl = await getDownloadStats();
    const online = await getHeartbeatOnlineStats();
    const pool = await getPool();
    const pendingResult = await pool.request().query(`
      SELECT
        SUM(CASE WHEN Status = N'PENDING' THEN 1 ELSE 0 END) AS PendingRequests,
        SUM(CASE WHEN Status = N'APPROVED' THEN 1 ELSE 0 END) AS ApprovedRequests
      FROM DownloadRequests
    `);
    const activeWindowsResult = await pool.request().query(`
      SELECT COUNT(1) AS ActiveWindows
      FROM MaintenanceWindows
      WHERE IsActive = 1 AND BlockDownloads = 1
    `);
    const limitAlerts = await getLimitAlerts(0.8);
    const pending = pendingResult.recordset[0] || {};
    const windows = activeWindowsResult.recordset[0] || {};

    res.json({
      software_total: list.length,
      installer_files_total: files.length,
      users_total: users.length,
      users_enabled: users.filter((u) => u.IsActive).length,
      users_active: Number(online.onlineUsers || 0),
      clients_online: Number(online.onlineClients || 0),
      heartbeat_online_window_seconds: HEARTBEAT_ONLINE_WINDOW_SECONDS,
      downloads_allowed_today: Number(dl.AllowedToday || 0),
      downloads_denied_today: Number(dl.DeniedToday || 0),
      download_events_total: Number(dl.TotalEvents || 0),
      download_requests_pending: Number(pending.PendingRequests || 0),
      download_requests_approved: Number(pending.ApprovedRequests || 0),
      maintenance_windows_active: Number(windows.ActiveWindows || 0),
      limit_alerts_total: Number(limitAlerts.length || 0)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/share/download/:token', downloadRateLimit, async (req, res) => {
  const clientIp = getClientIp(req);
  try {
    const token = String(req.params.token || '').trim();
    const resolved = await resolveShareDownloadByToken(token, clientIp);
    if (!resolved.ok) {
      res.status(resolved.status || 400).json({ error: resolved.error || 'share download denied' });
      return;
    }
    res.download(resolved.fullPath, resolved.fileName);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/files/*filePath', authenticateToken, downloadRateLimit, async (req, res) => {
  const clientIp = getClientIp(req);

  try {
    const rawPath = Array.isArray(req.params.filePath)
      ? req.params.filePath.join('/')
      : String(req.params.filePath || '');
    const fileName = normalizeRelativePath(decodeURIComponent(rawPath));
    const list = readJsonArray(DATA_FILE);
    const item = list.find((s) => s.file_name === fileName);

    if (!item) {
      await recordDownloadEvent(req.auth, 'unknown', fileName, false, 'file not mapped to software', clientIp);
      res.status(404).json({ error: 'file not mapped to software' });
      return;
    }

    const access = await evaluateDownloadAccess(item, req.auth, clientIp, fileName);
    if (!access.ok) {
      res.status(access.status).json({
        error: access.error,
        request_required: Boolean(access.request_required),
        request_id: access.request_id || null
      });
      return;
    }

    const fullPath = resolveInsideInstallers(fileName).fullPath;
    if (!fs.existsSync(fullPath)) {
      await recordDownloadEvent(req.auth, item.id, fileName, false, 'file not found', clientIp);
      res.status(404).json({ error: 'file not found on server' });
      return;
    }

    await recordDownloadEvent(req.auth, item.id, fileName, true, 'allowed', clientIp);
    res.download(fullPath, fileName);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/files/cloud/:softwareId', authenticateToken, downloadRateLimit, async (req, res) => {
  const clientIp = getClientIp(req);

  try {
    const softwareId = String(req.params.softwareId || '');
    const list = readJsonArray(DATA_FILE);
    const item = list.find((s) => s.id === softwareId);
    if (!item) {
      res.status(404).json({ error: 'software not found' });
      return;
    }

    if (!item.storage_url || item.storage_provider !== 'onedrive') {
      res.status(400).json({ error: 'software is not configured for onedrive storage' });
      return;
    }

    const access = await evaluateDownloadAccess(item, req.auth, clientIp, item.file_name || '');
    if (!access.ok) {
      res.status(access.status).json({
        error: access.error,
        request_required: Boolean(access.request_required),
        request_id: access.request_id || null
      });
      return;
    }

    const redirectUrl = buildCloudRedirectUrl(item.storage_url);
    await recordDownloadEvent(req.auth, item.id, item.file_name || '', true, 'allowed-redirect-onedrive', clientIp);
    res.redirect(redirectUrl);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.use((error, req, res, _next) => {
  const message = String(error?.message || 'Internal server error');
  const aborted = Boolean(req?.aborted) || message.toLowerCase().includes('request aborted');
  if (aborted) {
    if (res.headersSent) return;
    res.status(499).json({
      error: 'request aborted by client',
      requestId: req?.requestId || ''
    });
    return;
  }
  console.error(`[${req?.requestId || '-'}] unhandled-error:`, message);
  if (res.headersSent) return;
  res.status(500).json({
    error: message,
    requestId: req?.requestId || ''
  });
});

app.listen(PORT, async () => {
  try {
    await getPool();
    await ensureDatabaseObjects();
    console.log('[installer-server] MSSQL connected');
  } catch (error) {
    console.error('[installer-server] MSSQL connection failed:', error.message);
  }

  console.log(`[installer-server] running at http://localhost:${PORT}`);
  console.log(`[installer-server] admin ui: http://localhost:${PORT}/admin`);
  console.log(`[installer-server] installers dir: ${INSTALLERS_DIR}`);
  console.log(`[installer-server] repository file: ${DATA_FILE}`);
});
