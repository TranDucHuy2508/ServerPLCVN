# Installer Server (Standalone)

Server riêng để chứa bộ cài, phân quyền tải theo tài khoản client, và quản trị qua giao diện web.

## 1) Cài dependency

```bash
npm install
```

## 2) Cấu hình `.env`

```bash
copy .env.example .env
```

Điền thông tin MSSQL và `JWT_SECRET` trong `.env`.

Nếu SQL Server chạy theo named instance, điền thêm:

- `MSSQL_SERVER=127.0.0.1`
- `MSSQL_INSTANCE=CLASSE`

Biến bảo mật/quan sát mới:

- `LOG_REQUESTS=1` để bật request log.
- `LOGIN_RATE_LIMIT_MAX` + `LOGIN_RATE_LIMIT_WINDOW_MS` cho giới hạn login.
- `DOWNLOAD_RATE_LIMIT_MAX` + `DOWNLOAD_RATE_LIMIT_WINDOW_MS` cho giới hạn tải.

## 3) Tạo CSDL MSSQL

Chạy script:

- `db/schema.sql`
- Hoặc dùng file cài đặt đầy đủ có seed data:
- `db/install_full_seed.sql`

Schema gồm:

- `Roles`
- `Users`
- `UserSoftwarePermissions` (CanView, CanDownload, MaxDownloadsPerDay)
- `UserLoginAudits`
- `DownloadEvents`

Seed data mặc định:

- `admin / 123456`
- `client01 / 123456`
- `client02 / 123456`

## 4) Chạy server

```bash
npm start
```

Mặc định:

- API: `http://localhost:5050`
- Login UI: `http://localhost:5050/login`
- Admin UI: `http://localhost:5050/admin` (yêu cầu đăng nhập role `ADMIN`)

## 5) Bỏ bộ cài vào thư mục

- Thư mục chứa file cài: `installers/`

## 6) Quét và tự đăng ký repository

```bash
npm run scan
```

## Lệnh chất lượng code

```bash
npm run lint
npm run test
```

## Tài liệu kế hoạch
- Action plan: `docs/ACTION_PLAN_30_DAYS.md`
- Nâng cấp giao diện: `docs/UI_UPGRADE_PLAN.md`

## Luồng phân quyền

1. Client đăng nhập `POST /api/auth/login` để lấy JWT.
2. Client gọi `GET /api/software` kèm token -> server lọc theo `CanView`.
3. Khi tải `/files/:fileName`, server kiểm tra:
- `CanDownload`
- giới hạn tải tổng/ngày của phần mềm (`download_limit_per_day` trong software JSON)
- giới hạn tải user/ngày (`MaxDownloadsPerDay` hoặc `per_user_daily_limit`)
4. Mọi sự kiện tải được ghi vào `DownloadEvents`.

## Chức năng giao diện admin mới

- Dashboard realtime (software/files/users/download metrics)
- Quản lý software và giới hạn tải
- Quản lý chi tiết software: mô tả, vendor, homepage, cấu hình đề xuất
- Quản lý nơi lưu trữ: `local` / `onedrive` / `url`
- Quản lý nhiều phiên bản cho từng software
- Quản lý users (tạo/sửa role/kích hoạt/đổi mật khẩu)
- Phân quyền software cho từng user (view/download + limit user/day)
- Upload bộ cài, scan thư mục `installers/`
- Quản lý thư mục chứa software trên server (tạo/xóa thư mục rỗng, lọc file theo thư mục)

## Hỗ trợ OneDrive

Có hỗ trợ. Bạn cấu hình phần mềm với:

- `storage_provider = onedrive`
- `storage_url = link OneDrive chia sẻ`

Server sẽ phát link tải nội bộ dạng `/files/cloud/:softwareId`, kiểm tra quyền + giới hạn tải trước, rồi redirect sang OneDrive. Cách này vẫn giữ được kiểm soát phân quyền ở server.

## API chính

- `GET /health`
- `POST /api/auth/login`
- `GET /api/auth/me` (require token)
- `GET /api/software` (require token, đã lọc theo quyền)
- `GET /files/:fileName` (require token + quyền tải + kiểm tra limit)
- `GET /files/:filePath(*)` (hỗ trợ file trong thư mục con)
- `GET /api/software/all`
- `GET /api/files?folder=...`
- `GET /api/folders`
- `POST /api/folders`
- `DELETE /api/folders?path=...`
- `POST /api/software/scan`
- `POST /api/software/upload`
- `POST /api/software`
- `PUT /api/software/:id`
- `DELETE /api/software/:id`
- `GET /api/admin/stats` (require token ADMIN)
- `GET /api/admin/roles`
- `GET /api/admin/users`
- `POST /api/admin/users`
- `PUT /api/admin/users/:userId`
- `GET /api/admin/users/:userId/permissions`
- `PUT /api/admin/users/:userId/permissions`
- `POST /api/admin/software/:id/versions`
- `DELETE /api/admin/software/:id/versions/:versionId`
