/*
  Installer Manager - MSSQL Full Setup + Seed Data
  Chay file nay mot lan tren SQL Server de tao du lieu mau cho project.
*/

SET NOCOUNT ON;
GO

IF DB_ID(N'InstallerManager') IS NULL
BEGIN
  CREATE DATABASE InstallerManager;
END;
GO

USE InstallerManager;
GO

IF OBJECT_ID(N'dbo.DownloadEvents', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.UserLoginAudits', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.Roles (
    RoleId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    RoleCode NVARCHAR(50) NOT NULL UNIQUE,
    RoleName NVARCHAR(100) NOT NULL,
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Roles_CreatedAt DEFAULT SYSUTCDATETIME()
  );
END;
GO

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.Users (
    UserId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    Username NVARCHAR(100) NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    FullName NVARCHAR(150) NULL,
    AvatarUrl NVARCHAR(500) NULL,
    AvatarPosX INT NOT NULL CONSTRAINT DF_Users_AvatarPosX DEFAULT 50,
    AvatarPosY INT NOT NULL CONSTRAINT DF_Users_AvatarPosY DEFAULT 50,
    AvatarZoom DECIMAL(4,2) NOT NULL CONSTRAINT DF_Users_AvatarZoom DEFAULT 1.35,
    RoleId INT NOT NULL,
    IsActive BIT NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT 1,
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME(),
    LastLoginAt DATETIME2(0) NULL,
    CONSTRAINT UQ_Users_Username UNIQUE (Username),
    CONSTRAINT FK_Users_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles(RoleId)
  );
END;
GO

IF OBJECT_ID(N'dbo.UserSoftwarePermissions', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.UserSoftwarePermissions (
    UserId INT NOT NULL,
    SoftwareId NVARCHAR(100) NOT NULL,
    CanView BIT NOT NULL CONSTRAINT DF_UserSoftwarePermissions_CanView DEFAULT 1,
    CanDownload BIT NOT NULL CONSTRAINT DF_UserSoftwarePermissions_CanDownload DEFAULT 1,
    MaxDownloadsPerDay INT NULL,
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserSoftwarePermissions_CreatedAt DEFAULT SYSUTCDATETIME(),
    CreatedBy NVARCHAR(100) NULL,
    CONSTRAINT PK_UserSoftwarePermissions PRIMARY KEY (UserId, SoftwareId),
    CONSTRAINT FK_UserSoftwarePermissions_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId)
  );
END;
GO

IF OBJECT_ID(N'dbo.DownloadRequests', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.ClientHeartbeats', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.UserSessions', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.TokenDenyList', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.TokenDenyList (
    Jti NVARCHAR(80) NOT NULL PRIMARY KEY,
    SessionId UNIQUEIDENTIFIER NULL,
    UserId INT NULL,
    ExpiresAt DATETIME2(0) NULL,
    Reason NVARCHAR(300) NULL,
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_TokenDenyList_CreatedAt DEFAULT SYSUTCDATETIME()
  );
END;
GO

IF OBJECT_ID(N'dbo.MaintenanceWindows', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.Departments', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.Departments (
    DepartmentId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    DepartmentCode NVARCHAR(50) NOT NULL UNIQUE,
    DepartmentName NVARCHAR(120) NOT NULL,
    IsActive BIT NOT NULL CONSTRAINT DF_Departments_IsActive DEFAULT 1,
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Departments_CreatedAt DEFAULT SYSUTCDATETIME()
  );
END;
GO

IF OBJECT_ID(N'dbo.UserDepartments', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.UserDepartments (
    UserId INT NOT NULL,
    DepartmentId INT NOT NULL,
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserDepartments_CreatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_UserDepartments PRIMARY KEY (UserId, DepartmentId),
    CONSTRAINT FK_UserDepartments_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId),
    CONSTRAINT FK_UserDepartments_Departments FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(DepartmentId)
  );
END;
GO

IF OBJECT_ID(N'dbo.DepartmentSoftwarePolicies', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.PermissionAuditLogs', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.DownloadShareLinks', N'U') IS NULL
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
END;
GO

IF OBJECT_ID(N'dbo.DownloadShareLinkEvents', N'U') IS NULL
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
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_RoleId' AND object_id = OBJECT_ID(N'dbo.Users'))
  CREATE INDEX IX_Users_RoleId ON dbo.Users(RoleId);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserSoftwarePermissions_SoftwareId' AND object_id = OBJECT_ID(N'dbo.UserSoftwarePermissions'))
  CREATE INDEX IX_UserSoftwarePermissions_SoftwareId ON dbo.UserSoftwarePermissions(SoftwareId);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DownloadEvents_SoftwareId_CreatedAt' AND object_id = OBJECT_ID(N'dbo.DownloadEvents'))
  CREATE INDEX IX_DownloadEvents_SoftwareId_CreatedAt ON dbo.DownloadEvents(SoftwareId, CreatedAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DownloadEvents_UserId_SoftwareId_CreatedAt' AND object_id = OBJECT_ID(N'dbo.DownloadEvents'))
  CREATE INDEX IX_DownloadEvents_UserId_SoftwareId_CreatedAt ON dbo.DownloadEvents(UserId, SoftwareId, CreatedAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DownloadRequests_Status_RequestedAt' AND object_id = OBJECT_ID(N'dbo.DownloadRequests'))
  CREATE INDEX IX_DownloadRequests_Status_RequestedAt ON dbo.DownloadRequests(Status, RequestedAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DownloadRequests_User_Software' AND object_id = OBJECT_ID(N'dbo.DownloadRequests'))
  CREATE INDEX IX_DownloadRequests_User_Software ON dbo.DownloadRequests(UserId, SoftwareId, RequestedAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_ClientHeartbeats_User_Client' AND object_id = OBJECT_ID(N'dbo.ClientHeartbeats'))
  CREATE UNIQUE INDEX UX_ClientHeartbeats_User_Client ON dbo.ClientHeartbeats(UserId, ClientId);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ClientHeartbeats_LastSeenAt' AND object_id = OBJECT_ID(N'dbo.ClientHeartbeats'))
  CREATE INDEX IX_ClientHeartbeats_LastSeenAt ON dbo.ClientHeartbeats(LastSeenAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserSessions_UserId_CreatedAt' AND object_id = OBJECT_ID(N'dbo.UserSessions'))
  CREATE INDEX IX_UserSessions_UserId_CreatedAt ON dbo.UserSessions(UserId, CreatedAt DESC);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserSessions_AccessJti' AND object_id = OBJECT_ID(N'dbo.UserSessions'))
  CREATE INDEX IX_UserSessions_AccessJti ON dbo.UserSessions(AccessJti);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UserSessions_RefreshExpiresAt' AND object_id = OBJECT_ID(N'dbo.UserSessions'))
  CREATE INDEX IX_UserSessions_RefreshExpiresAt ON dbo.UserSessions(RefreshExpiresAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_TokenDenyList_ExpiresAt' AND object_id = OBJECT_ID(N'dbo.TokenDenyList'))
  CREATE INDEX IX_TokenDenyList_ExpiresAt ON dbo.TokenDenyList(ExpiresAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_PermissionAuditLogs_TargetUser_ChangedAt' AND object_id = OBJECT_ID(N'dbo.PermissionAuditLogs'))
  CREATE INDEX IX_PermissionAuditLogs_TargetUser_ChangedAt ON dbo.PermissionAuditLogs(TargetUserId, ChangedAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DownloadShareLinks_ExpiresAt' AND object_id = OBJECT_ID(N'dbo.DownloadShareLinks'))
  CREATE INDEX IX_DownloadShareLinks_ExpiresAt ON dbo.DownloadShareLinks(ExpiresAt);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DownloadShareLinks_SoftwareId' AND object_id = OBJECT_ID(N'dbo.DownloadShareLinks'))
  CREATE INDEX IX_DownloadShareLinks_SoftwareId ON dbo.DownloadShareLinks(SoftwareId);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DownloadShareLinkEvents_ShareId_CreatedAt' AND object_id = OBJECT_ID(N'dbo.DownloadShareLinkEvents'))
  CREATE INDEX IX_DownloadShareLinkEvents_ShareId_CreatedAt ON dbo.DownloadShareLinkEvents(ShareId, CreatedAt DESC);
GO

MERGE dbo.Roles AS T
USING (
  SELECT N'ADMIN' AS RoleCode, N'Quản trị' AS RoleName
  UNION ALL
  SELECT N'CLIENT', N'Người dùng client'
) S
ON T.RoleCode = S.RoleCode
WHEN MATCHED THEN
  UPDATE SET RoleName = S.RoleName
WHEN NOT MATCHED THEN
  INSERT (RoleCode, RoleName) VALUES (S.RoleCode, S.RoleName);
GO

/*
  Mat khau mac dinh cho tai khoan duoc seed: 123456
  Bcrypt hash da tao san.
*/
DECLARE @DefaultHash NVARCHAR(255) = N'$2b$10$SyD9i2TRF/yVB1MTnPjYQeiRzq/S0y5ZR3sdIZ9YXeDrouBF9ls/m';

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Username = N'admin')
BEGIN
  INSERT INTO dbo.Users (Username, PasswordHash, FullName, RoleId, IsActive)
  SELECT N'admin', @DefaultHash, N'Admin Installer', RoleId, 1
  FROM dbo.Roles WHERE RoleCode = N'ADMIN';
END;

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Username = N'client01')
BEGIN
  INSERT INTO dbo.Users (Username, PasswordHash, FullName, RoleId, IsActive)
  SELECT N'client01', @DefaultHash, N'Client 01', RoleId, 1
  FROM dbo.Roles WHERE RoleCode = N'CLIENT';
END;

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Username = N'client02')
BEGIN
  INSERT INTO dbo.Users (Username, PasswordHash, FullName, RoleId, IsActive)
  SELECT N'client02', @DefaultHash, N'Client 02', RoleId, 1
  FROM dbo.Roles WHERE RoleCode = N'CLIENT';
END;
GO

DECLARE @Client01Id INT = (SELECT TOP 1 UserId FROM dbo.Users WHERE Username = N'client01');
DECLARE @Client02Id INT = (SELECT TOP 1 UserId FROM dbo.Users WHERE Username = N'client02');
DECLARE @AdminId INT = (SELECT TOP 1 UserId FROM dbo.Users WHERE Username = N'admin');

/* Danh sach software id can trung voi software.local.json */
DECLARE @Software TABLE (SoftwareId NVARCHAR(100));
INSERT INTO @Software(SoftwareId)
VALUES
(N'google-chrome'),
(N'7zip'),
(N'nodejs'),
(N'vscode'),
(N'git'),
(N'teamviewer'),
(N'anydesk'),
(N'notepad-plus-plus'),
(N'tia-portal'),
(N'mysql'),
(N'mssql'),
(N'gx-works'),
(N'microsoft-office'),
(N'easybuilder-pro');

/* Seed quyen cho client01: full view + download, limit 20/ngay */
MERGE dbo.UserSoftwarePermissions AS T
USING (
  SELECT @Client01Id AS UserId, SoftwareId, CAST(1 AS BIT) AS CanView, CAST(1 AS BIT) AS CanDownload, 20 AS MaxDownloadsPerDay
  FROM @Software
) S
ON T.UserId = S.UserId AND T.SoftwareId = S.SoftwareId
WHEN MATCHED THEN
  UPDATE SET CanView = S.CanView, CanDownload = S.CanDownload, MaxDownloadsPerDay = S.MaxDownloadsPerDay
WHEN NOT MATCHED THEN
  INSERT (UserId, SoftwareId, CanView, CanDownload, MaxDownloadsPerDay, CreatedBy)
  VALUES (S.UserId, S.SoftwareId, S.CanView, S.CanDownload, S.MaxDownloadsPerDay, N'seed');

/* Seed quyen cho client02: chi mot nhom software */
MERGE dbo.UserSoftwarePermissions AS T
USING (
  SELECT @Client02Id AS UserId, V.SoftwareId, CAST(1 AS BIT) AS CanView, CAST(1 AS BIT) AS CanDownload, 8 AS MaxDownloadsPerDay
  FROM (VALUES
    (N'google-chrome'),
    (N'7zip'),
    (N'nodejs'),
    (N'vscode'),
    (N'git')
  ) V(SoftwareId)
) S
ON T.UserId = S.UserId AND T.SoftwareId = S.SoftwareId
WHEN MATCHED THEN
  UPDATE SET CanView = S.CanView, CanDownload = S.CanDownload, MaxDownloadsPerDay = S.MaxDownloadsPerDay
WHEN NOT MATCHED THEN
  INSERT (UserId, SoftwareId, CanView, CanDownload, MaxDownloadsPerDay, CreatedBy)
  VALUES (S.UserId, S.SoftwareId, S.CanView, S.CanDownload, S.MaxDownloadsPerDay, N'seed');
GO

/* Seed phong ban + mapping user */
MERGE dbo.Departments AS T
USING (
  SELECT N'AUTOMATION' AS DepartmentCode, N'Phong tu dong hoa' AS DepartmentName
  UNION ALL SELECT N'IT', N'Phong CNTT'
  UNION ALL SELECT N'OFFICE', N'Văn phòng'
) S
ON T.DepartmentCode = S.DepartmentCode
WHEN MATCHED THEN UPDATE SET DepartmentName = S.DepartmentName, IsActive = 1
WHEN NOT MATCHED THEN
  INSERT(DepartmentCode, DepartmentName, IsActive) VALUES(S.DepartmentCode, S.DepartmentName, 1);
GO

DECLARE @DepAutomation INT = (SELECT TOP 1 DepartmentId FROM dbo.Departments WHERE DepartmentCode = N'AUTOMATION');
DECLARE @DepIT INT = (SELECT TOP 1 DepartmentId FROM dbo.Departments WHERE DepartmentCode = N'IT');
DECLARE @DepOffice INT = (SELECT TOP 1 DepartmentId FROM dbo.Departments WHERE DepartmentCode = N'OFFICE');

MERGE dbo.UserDepartments AS T
USING (
  SELECT @Client01Id AS UserId, @DepAutomation AS DepartmentId
  UNION ALL SELECT @Client02Id, @DepIT
  UNION ALL SELECT @AdminId, @DepIT
) S
ON T.UserId = S.UserId AND T.DepartmentId = S.DepartmentId
WHEN NOT MATCHED THEN INSERT(UserId, DepartmentId) VALUES(S.UserId, S.DepartmentId);
GO

/* Seed policy theo phong ban */
MERGE dbo.DepartmentSoftwarePolicies AS T
USING (
  SELECT @DepAutomation AS DepartmentId, N'tia-portal' AS SoftwareId, 1 AS CanView, 1 AS CanDownload, 5 AS MaxDownloadsPerDay, 1 AS RequiresApproval
  UNION ALL SELECT @DepAutomation, N'gx-works', 1, 1, 8, 0
  UNION ALL SELECT @DepIT, N'nodejs', 1, 1, 12, 0
  UNION ALL SELECT @DepIT, N'git', 1, 1, 12, 0
  UNION ALL SELECT @DepOffice, N'microsoft-office', 1, 1, 6, 1
) S
ON T.DepartmentId = S.DepartmentId AND T.SoftwareId = S.SoftwareId
WHEN MATCHED THEN
  UPDATE SET CanView = S.CanView, CanDownload = S.CanDownload, MaxDownloadsPerDay = S.MaxDownloadsPerDay, RequiresApproval = S.RequiresApproval
WHEN NOT MATCHED THEN
  INSERT(DepartmentId, SoftwareId, CanView, CanDownload, MaxDownloadsPerDay, RequiresApproval)
  VALUES(S.DepartmentId, S.SoftwareId, S.CanView, S.CanDownload, S.MaxDownloadsPerDay, S.RequiresApproval);
GO

/* Seed cua so bao tri ngoai gio: 22:00 -> 05:00 moi ngay */
IF NOT EXISTS (SELECT 1 FROM dbo.MaintenanceWindows WHERE WindowName = N'Khoang bao tri dem')
BEGIN
  INSERT INTO dbo.MaintenanceWindows(WindowName, DaysOfWeek, StartMinute, EndMinute, IsActive, BlockDownloads)
  VALUES (N'Khoang bao tri dem', N'0,1,2,3,4,5,6', 1320, 300, 1, 1);
END;
GO

/* Seed yeu cau tai pending */
IF NOT EXISTS (SELECT 1 FROM dbo.DownloadRequests WHERE SoftwareId = N'tia-portal')
BEGIN
  INSERT INTO dbo.DownloadRequests(UserId, Username, SoftwareId, FileName, Status, ReviewNote)
  VALUES
  (@Client01Id, N'client01', N'tia-portal', N'tia-portal\\setup.exe', N'PENDING', N'Seed request');
END;
GO

/* Seed login audit */
INSERT INTO dbo.UserLoginAudits (UserId, Username, IsSuccess, Message, ClientIp)
SELECT U.UserId, U.Username, 1, N'Login success (seed)', N'127.0.0.1'
FROM dbo.Users U
WHERE U.Username IN (N'admin', N'client01', N'client02')
  AND NOT EXISTS (
    SELECT 1 FROM dbo.UserLoginAudits A
    WHERE A.UserId = U.UserId AND A.Message = N'Login success (seed)'
  );
GO

/* Seed download events de card hien thi luot tai */
IF NOT EXISTS (SELECT 1 FROM dbo.DownloadEvents WHERE Reason = N'seed-allowed')
BEGIN
  INSERT INTO dbo.DownloadEvents (UserId, Username, SoftwareId, FileName, IsAllowed, Reason, ClientIp, CreatedAt)
  VALUES
  ((SELECT UserId FROM dbo.Users WHERE Username = N'client01'), N'client01', N'google-chrome', N'chrome_installer.exe', 1, N'seed-allowed', N'127.0.0.1', DATEADD(HOUR, -1, SYSUTCDATETIME())),
  ((SELECT UserId FROM dbo.Users WHERE Username = N'client01'), N'client01', N'vscode', N'vscode_setup.exe', 1, N'seed-allowed', N'127.0.0.1', DATEADD(HOUR, -2, SYSUTCDATETIME())),
  ((SELECT UserId FROM dbo.Users WHERE Username = N'client02'), N'client02', N'nodejs', N'nodejs-lts.msi', 1, N'seed-allowed', N'127.0.0.1', DATEADD(HOUR, -3, SYSUTCDATETIME())),
  ((SELECT UserId FROM dbo.Users WHERE Username = N'client02'), N'client02', N'git', N'git_setup.exe', 1, N'seed-allowed', N'127.0.0.1', DATEADD(HOUR, -5, SYSUTCDATETIME())),
  ((SELECT UserId FROM dbo.Users WHERE Username = N'client01'), N'client01', N'tia-portal', N'tia_portal_setup.exe', 0, N'seed-denied-limit', N'127.0.0.1', DATEADD(HOUR, -6, SYSUTCDATETIME()));
END;
GO

PRINT N'Hoan tat tao schema + seed data cho InstallerManager.';
PRINT N'Tai khoan mac dinh: admin / 123456, client01 / 123456, client02 / 123456';
GO
