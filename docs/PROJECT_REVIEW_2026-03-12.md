# Đánh Giá Tổng Thể Project `installer-server` (12/03/2026)

## 1) Mục tiêu đánh giá
- Chụp nhanh hiện trạng thực tế sau các vòng triển khai.
- Xác định phần đã làm được, phần còn yếu, và thứ tự nâng cấp.
- Tạo mốc để tạm dừng server và chuyển sang chỉnh sửa phía client.

## 2) Phạm vi đã quét
- Cấu trúc source backend: `src/`
- Giao diện admin: `public/`
- DB schema + seed: `db/schema.sql`, `db/install_full_seed.sql`
- Tài liệu hiện có: `README.md`, `docs/ACTION_PLAN_30_DAYS.md`, `docs/UI_UPGRADE_PLAN.md`
- Script vận hành: `package.json`

## 3) Những gì đã làm được
### 3.1 Backend/API
- Có xác thực JWT và phân quyền admin/client.
- Tách module chính theo nhóm nghiệp vụ:
  - `auth`, `software`, `files`, `users`
- Có quản lý:
  - phần mềm, phiên bản, upload bộ cài, scan thư mục
  - user, quyền tải, workflow duyệt tải
  - phòng ban, policy theo phòng ban, audit quyền
  - maintenance window, limit cảnh báo
- Hỗ trợ upload nhiều file cho 1 phần mềm.
- Hỗ trợ upload icon lên server (`/api/admin/software/icon-upload`).
- Có chống lỗi upload bị gián đoạn tốt hơn và trả lỗi rõ hơn.

### 3.2 Dữ liệu & lưu trữ
- Dùng `software.json` làm repository runtime.
- Có kết nối MSSQL cho user/permission/audit/download events.
- Tạo thư mục lưu trữ theo danh mục/phần mềm trong `installers/`.
- Xóa phần mềm có xóa kèm thư mục lưu trữ.

### 3.3 UI Admin
- Sidebar + topbar + footer đã được hiện đại hóa đáng kể.
- Tab phần mềm dạng card, có icon, badge, chỉ số tải.
- Có popup chi tiết, popup thêm phần mềm, popup quản lý danh mục.
- Có progress bar upload và toast thông báo.

## 4) Điểm còn yếu / cần cải thiện
### 4.1 Kiến trúc
- `src/index.js` vẫn lớn, còn nhiều logic dính chặt vào app bootstrap.
- Chưa tách đủ service/repository cho `departments`, `maintenance`, `audit`, `stats`.

### 4.2 Chất lượng dữ liệu
- Đang dùng đồng thời JSON + MSSQL, chưa có chiến lược đồng bộ chính thức.
- Một số nội dung tiếng Việt trong docs còn lỗi encoding.
- Chuẩn dữ liệu icon/path chưa có policy validation chặt.

### 4.3 Độ tin cậy upload
- Upload nhiều file đã có, nhưng chưa có resumable/chunk upload.
- Chưa có job nền verify checksum toàn bộ package sau upload lớn.

### 4.4 Security/Operations
- Chưa có cơ chế secrets rotation, chưa có hardening checklist đầy đủ.
- Thiếu dashboard vận hành tập trung (error rate, upload failure rate, DB health).
- Chưa có backup/restore quy trình hoá và kiểm thử định kỳ.

### 4.5 Test coverage
- Có smoke test, nhưng thiếu integration test cho các luồng quan trọng:
  - request/approve download
  - policy theo user/phòng ban
  - upload multi-file + delete storage cleanup

## 5) Rủi ro kỹ thuật hiện tại
- Rủi ro sai lệch giữa metadata trong `software.json` và trạng thái file thực tế.
- Rủi ro hồi quy UI do thay đổi nhanh nhiều tính năng trên 1 file `admin.js`.
- Rủi ro encoding tiếng Việt khi chỉnh sửa file bằng tool/IDE không thống nhất UTF-8.

## 6) Đề xuất nâng cấp theo ưu tiên
## P0 (nên làm ngay)
- Chuẩn hóa lại encoding UTF-8 toàn bộ docs/public JS/HTML.
- Viết integration test cho 5 luồng chính:
  - login/admin auth
  - create software + upload multi-file
  - delete software + delete folder
  - user permission matrix
  - workflow approve/reject
- Tách `admin.js` theo module nhỏ (software/users/files/dashboard).

## P1 (ngắn hạn)
- Thêm package manifest cho phần mềm nhiều file (file chính, file phụ, checksum từng file).
- Thêm xác thực icon upload:
  - giới hạn định dạng
  - resize/optimize
  - cleanup icon không dùng.
- Bổ sung trang monitoring nội bộ: số lỗi API, tải thất bại, queue upload.

## P2 (trung hạn)
- Chuyển dần repository phần mềm từ JSON sang MSSQL (single source of truth).
- Chunk upload/resumable upload cho file lớn.
- Job nền quét integrity kho bộ cài và cảnh báo sai lệch metadata/file.

## 7) Tính năng nên thêm
- Bulk import software từ folder/package manifest.
- Version compare thông minh + rollback version.
- Quota theo nhóm phòng ban và cảnh báo theo ngưỡng.
- Export báo cáo tải theo user/phòng ban/phần mềm (CSV/Excel).
- SSO nội bộ (AD/LDAP/OIDC) thay cho tài khoản local về lâu dài.

## 8) Kế hoạch khi quay lại client
- Đồng bộ giao thức API client với server mới:
  - auth/login token
  - trạng thái kết nối server
  - lấy danh sách software theo quyền
  - request/approve flow
- Tối ưu detect phần mềm đã cài (đa phiên bản) và map với metadata server.
- Nâng UI client:
  - trạng thái download/install realtime
  - xem chi tiết nhiều phiên bản đã cài
  - log rõ lỗi theo từng bước.

## 9) Kết luận
- Project đã đạt mức dùng thực tế nội bộ với nhiều tính năng quản trị quan trọng.
- Trọng tâm nâng cấp tiếp theo nên là: ổn định kiến trúc, test coverage, và đồng bộ dữ liệu.
- Có thể tạm chốt server ở trạng thái hiện tại để chuyển ưu tiên sang chỉnh sửa client.
