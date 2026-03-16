/*
  MSSQL schema cho Installer Server
  Muc tieu:
  - Client phai dang nhap moi xem duoc danh sach phan mem
  - Phan quyen theo user: xem/tai theo tung SoftwareId
  - Ho tro gioi han tai theo user va theo phan mem
*/

IF DB_ID(N'InstallerManager') IS NULL
BEGIN
  CREATE DATABASE InstallerManager;
END;
GO

USE InstallerManager;
GO

IF OBJECT_ID(N'dbo.DownloadEvents', N'U') IS NOT NULL DROP TABLE dbo.DownloadEvents;
IF OBJECT_ID(N'dbo.UserLoginAudits', N'U') IS NOT NULL DROP TABLE dbo.UserLoginAudits;
IF OBJECT_ID(N'dbo.ClientHeartbeats', N'U') IS NOT NULL DROP TABLE dbo.ClientHeartbeats;
IF OBJECT_ID(N'dbo.TokenDenyList', N'U') IS NOT NULL DROP TABLE dbo.TokenDenyList;
IF OBJECT_ID(N'dbo.UserSessions', N'U') IS NOT NULL DROP TABLE dbo.UserSessions;
IF OBJECT_ID(N'dbo.PermissionAuditLogs', N'U') IS NOT NULL DROP TABLE dbo.PermissionAuditLogs;
IF OBJECT_ID(N'dbo.DownloadRequests', N'U') IS NOT NULL DROP TABLE dbo.DownloadRequests;
IF OBJECT_ID(N'dbo.DepartmentSoftwarePolicies', N'U') IS NOT NULL DROP TABLE dbo.DepartmentSoftwarePolicies;
IF OBJECT_ID(N'dbo.UserDepartments', N'U') IS NOT NULL DROP TABLE dbo.UserDepartments;
IF OBJECT_ID(N'dbo.Departments', N'U') IS NOT NULL DROP TABLE dbo.Departments;
IF OBJECT_ID(N'dbo.MaintenanceWindows', N'U') IS NOT NULL DROP TABLE dbo.MaintenanceWindows;
IF OBJECT_ID(N'dbo.UserSoftwarePermissions', N'U') IS NOT NULL DROP TABLE dbo.UserSoftwarePermissions;
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL DROP TABLE dbo.Users;
IF OBJECT_ID(N'dbo.Roles', N'U') IS NOT NULL DROP TABLE dbo.Roles;
GO

CREATE TABLE dbo.Roles (
  RoleId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  RoleCode NVARCHAR(50) NOT NULL UNIQUE,
  RoleName NVARCHAR(100) NOT NULL,
  CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Roles_CreatedAt DEFAULT SYSUTCDATETIME()
);
GO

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
GO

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
GO

CREATE TABLE dbo.UserLoginAudits (
  AuditId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  UserId INT NULL,
  Username NVARCHAR(100) NULL,
  IsSuccess BIT NOT NULL,
  Message NVARCHAR(300) NULL,
  ClientIp NVARCHAR(64) NULL,
  CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserLoginAudits_CreatedAt DEFAULT SYSUTCDATETIME()
);
GO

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
GO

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
GO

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
GO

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
GO

CREATE TABLE dbo.TokenDenyList (
  Jti NVARCHAR(80) NOT NULL PRIMARY KEY,
  SessionId UNIQUEIDENTIFIER NULL,
  UserId INT NULL,
  ExpiresAt DATETIME2(0) NULL,
  Reason NVARCHAR(300) NULL,
  CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_TokenDenyList_CreatedAt DEFAULT SYSUTCDATETIME()
);
GO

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
GO

CREATE TABLE dbo.Departments (
  DepartmentId INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
  DepartmentCode NVARCHAR(50) NOT NULL UNIQUE,
  DepartmentName NVARCHAR(120) NOT NULL,
  IsActive BIT NOT NULL CONSTRAINT DF_Departments_IsActive DEFAULT 1,
  CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Departments_CreatedAt DEFAULT SYSUTCDATETIME()
);
GO

CREATE TABLE dbo.UserDepartments (
  UserId INT NOT NULL,
  DepartmentId INT NOT NULL,
  CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserDepartments_CreatedAt DEFAULT SYSUTCDATETIME(),
  CONSTRAINT PK_UserDepartments PRIMARY KEY (UserId, DepartmentId),
  CONSTRAINT FK_UserDepartments_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId),
  CONSTRAINT FK_UserDepartments_Departments FOREIGN KEY (DepartmentId) REFERENCES dbo.Departments(DepartmentId)
);
GO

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
GO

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
GO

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
GO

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
GO

CREATE INDEX IX_Users_RoleId ON dbo.Users(RoleId);
CREATE INDEX IX_UserSoftwarePermissions_SoftwareId ON dbo.UserSoftwarePermissions(SoftwareId);
CREATE INDEX IX_DownloadEvents_SoftwareId_CreatedAt ON dbo.DownloadEvents(SoftwareId, CreatedAt);
CREATE INDEX IX_DownloadEvents_UserId_SoftwareId_CreatedAt ON dbo.DownloadEvents(UserId, SoftwareId, CreatedAt);
CREATE INDEX IX_DownloadRequests_Status_RequestedAt ON dbo.DownloadRequests(Status, RequestedAt);
CREATE INDEX IX_DownloadRequests_User_Software ON dbo.DownloadRequests(UserId, SoftwareId, RequestedAt);
CREATE UNIQUE INDEX UX_ClientHeartbeats_User_Client ON dbo.ClientHeartbeats(UserId, ClientId);
CREATE INDEX IX_ClientHeartbeats_LastSeenAt ON dbo.ClientHeartbeats(LastSeenAt);
CREATE INDEX IX_UserSessions_UserId_CreatedAt ON dbo.UserSessions(UserId, CreatedAt DESC);
CREATE INDEX IX_UserSessions_AccessJti ON dbo.UserSessions(AccessJti);
CREATE INDEX IX_UserSessions_RefreshExpiresAt ON dbo.UserSessions(RefreshExpiresAt);
CREATE INDEX IX_TokenDenyList_ExpiresAt ON dbo.TokenDenyList(ExpiresAt);
CREATE INDEX IX_PermissionAuditLogs_TargetUser_ChangedAt ON dbo.PermissionAuditLogs(TargetUserId, ChangedAt);
CREATE INDEX IX_DownloadShareLinks_ExpiresAt ON dbo.DownloadShareLinks(ExpiresAt);
CREATE INDEX IX_DownloadShareLinks_SoftwareId ON dbo.DownloadShareLinks(SoftwareId);
CREATE INDEX IX_DownloadShareLinkEvents_ShareId_CreatedAt ON dbo.DownloadShareLinkEvents(ShareId, CreatedAt DESC);
GO

INSERT INTO dbo.Roles (RoleCode, RoleName)
VALUES (N'ADMIN', N'Quản trị'), (N'CLIENT', N'Người dùng client');
GO

/*
  Tao hash bcrypt bang NodeJS:
  node -e "const b=require('bcryptjs'); console.log(b.hashSync('123456',10))"
*/
DECLARE @AdminHash NVARCHAR(255) = N'$2b$10$REPLACE_WITH_BCRYPT_HASH';
DECLARE @ClientHash NVARCHAR(255) = N'$2b$10$REPLACE_WITH_BCRYPT_HASH';

INSERT INTO dbo.Users (Username, PasswordHash, FullName, RoleId, IsActive)
SELECT N'admin', @AdminHash, N'Tai khoan quan tri', RoleId, 1
FROM dbo.Roles WHERE RoleCode = N'ADMIN';

INSERT INTO dbo.Users (Username, PasswordHash, FullName, RoleId, IsActive)
SELECT N'client01', @ClientHash, N'Tai khoan client 01', RoleId, 1
FROM dbo.Roles WHERE RoleCode = N'CLIENT';
GO

/*
  Phan quyen mau cho client01
  SoftwareId phai trung voi field "id" trong software.json
*/
INSERT INTO dbo.UserSoftwarePermissions (UserId, SoftwareId, CanView, CanDownload, MaxDownloadsPerDay, CreatedBy)
SELECT u.UserId, v.SoftwareId, 1, 1, 10, N'admin'
FROM dbo.Users u
CROSS APPLY (
  VALUES
    (N'google-chrome'),
    (N'7zip'),
    (N'nodejs-lts'),
    (N'vscode'),
    (N'git')
) v(SoftwareId)
WHERE u.Username = N'client01';
GO

/* Mẫu truy vấn quản trị */
-- Danh sach user
-- SELECT u.UserId, u.Username, u.FullName, u.IsActive, r.RoleCode, u.LastLoginAt
-- FROM dbo.Users u
-- JOIN dbo.Roles r ON r.RoleId = u.RoleId
-- ORDER BY u.Username;

-- Quyen cua 1 user
-- SELECT p.UserId, u.Username, p.SoftwareId, p.CanView, p.CanDownload, p.MaxDownloadsPerDay
-- FROM dbo.UserSoftwarePermissions p
-- JOIN dbo.Users u ON u.UserId = p.UserId
-- WHERE u.Username = N'client01'
-- ORDER BY p.SoftwareId;

-- Luot tai trong 24h cua 1 user + 1 software
-- SELECT COUNT(1) AS Total
-- FROM dbo.DownloadEvents
-- WHERE UserId = 2 AND SoftwareId = N'google-chrome'
--   AND IsAllowed = 1
--   AND CreatedAt >= DATEADD(HOUR, -24, SYSUTCDATETIME());
