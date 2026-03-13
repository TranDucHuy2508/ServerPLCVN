# Đánh Giá Tổng Thể Project `installer-server`

## 1. Tóm tắt hiện trạng
- Server đã có đầy đủ nền tảng vận hành:
  - API quản lý phần mềm + phiên bản.
  - Upload bộ cài, quản lý thư mục server.
  - Auth bằng JWT, phân quyền user, role.
  - Workflow yêu cầu tải/phê duyệt.
  - Chính sách theo phòng ban.
  - Cảnh báo giới hạn tải.
  - Audit thay đổi quyền.
  - Admin UI đa tab khá đầy đủ.
- Dự án đang chạy được thực tế, nhưng bắt đầu xuất hiện dấu hiệu cần tái cấu trúc để scale và bảo trì lâu dài.

## 2. Điểm mạnh
- Tính năng nghiệp vụ đa dạng, bám sát bài toán nội bộ IT/OT.
- Luồng bảo mật cơ bản đã có:
  - Bắt buộc token cho admin API.
  - Phân role `ADMIN`/`CLIENT`.
  - Ghi log sự kiện tải và đăng nhập.
- Khả năng mở rộng tốt ở mức dữ liệu:
  - MSSQL schema đã có các bảng cho policy, maintenance, workflow, audit.
- UI admin trực quan, đã có dashboard và các tab quản trị chính.

## 3. Vấn đề cần cải thiện (ưu tiên cao)
1. **Monolith file quá lớn**
- `src/index.js` và `public/admin.js` quá dài.
- Rủi ro:
  - Khó test đơn vị.
  - Dễ phát sinh bug dây chuyền khi sửa.
  - Onboarding người mới khó.

2. **Thiếu tầng kiến trúc rõ ràng**
- Chưa tách service/repository/controller theo domain.
- Logic business, DB query và route đang dính chặt.

3. **Thiếu kiểm thử tự động**
- Chưa có unit test/integration test/e2e test cho API quan trọng:
  - Login/auth.
  - Download access policy.
  - Workflow approve/reject.
  - Maintenance blocking.

4. **Thiếu chuẩn hóa validation & error format**
- Input validation còn rải rác.
- Response lỗi chưa đồng nhất schema.

5. **Bảo mật nâng cao chưa đầy đủ**
- Chưa có rate limit cho auth/download endpoint.
- Chưa có CSRF strategy cho admin UI (nếu sau này dùng cookie/session).
- Chưa có rotate/blacklist token khi logout (client-side logout hiện tại chỉ xóa local token).

6. **Vấn đề i18n/encoding từng xảy ra**
- Đã gặp lỗi font/chuỗi tiếng Việt.
- Cần policy encoding thống nhất (UTF-8 không BOM) ở mọi file dữ liệu.

## 4. Chức năng cần nâng cấp
1. **Workflow duyệt tải**
- Thêm SLA/timeout cho request pending.
- Thêm bulk approve/reject.
- Thêm lý do reject bắt buộc.
- Thêm thông báo realtime (WebSocket/SSE).

2. **Bảo trì**
- Hỗ trợ timezone theo server cấu hình.
- Hỗ trợ lịch lặp theo mẫu (weekday/weekend/holiday).
- Có nút override khẩn cấp (maintenance bypass).

3. **Phân quyền phòng ban**
- Hỗ trợ policy kế thừa theo nhóm/OU.
- Hỗ trợ conflict resolution rõ ràng (user-level vs department-level).
- Màn hình explain policy: “vì sao user được/không được tải”.

4. **Kho bộ cài**
- Upload chunk/resume cho file lớn.
- Hash verification pipeline chuẩn (sha256 bắt buộc với file production).
- Retention policy + dọn dẹp file mồ côi.
- Versioned storage path và immutable artifact.

5. **Audit**
- Bổ sung audit cho:
  - Tạo/sửa/xóa software.
  - Upload/delete file.
  - Thay đổi maintenance windows.
- Search/filter/export audit CSV.

## 5. Chức năng nên thêm mới
1. **Notification center**
- Cảnh báo gần vượt hạn mức.
- Cảnh báo login thất bại bất thường.
- Cảnh báo checksum mismatch.

2. **Job scheduler / queue**
- Chạy tác vụ nền:
  - Scan repository.
  - Verify checksum định kỳ.
  - Đồng bộ metadata cloud.

3. **Observability**
- Structured logging (JSON logs).
- Tracing request-id.
- Metrics Prometheus (latency, error rate, download throughput).

4. **Backup & DR**
- Backup policy cho DB + metadata file repository.
- Khả năng restore theo mốc thời gian.

5. **API versioning**
- `/api/v1/...` để tránh breaking change khi mở rộng client.

## 6. Đề xuất tái cấu trúc kỹ thuật
- Tách code server theo module:
  - `src/modules/auth/*`
  - `src/modules/software/*`
  - `src/modules/workflow/*`
  - `src/modules/policy/*`
  - `src/modules/files/*`
  - `src/modules/audit/*`
- Tách các lớp:
  - `routes` -> `controllers` -> `services` -> `repositories`.
- Dùng middleware chung:
  - validation (`zod`/`joi`),
  - error handler chuẩn,
  - auth/role guard thống nhất.

## 7. Lộ trình nâng cấp đề xuất
### Phase A (1-2 tuần)
- Chuẩn hóa validation + error response.
- Tách module auth/software/files khỏi `index.js`.
- Bổ sung test smoke cho endpoint quan trọng.

### Phase B (2-4 tuần)
- Hoàn thiện workflow UI nâng cao (bulk action, SLA, filter mạnh).
- Hoàn thiện audit đầy đủ + export.
- Thêm rate limit và security hardening.

### Phase C (4-6 tuần)
- Thêm queue/scheduler + notification.
- Thêm observability stack.
- Tối ưu hiệu năng và chuẩn hóa release process.

## 8. Checklist kỹ thuật nên áp dụng ngay
- [ ] Thêm ESLint + Prettier + lint script.
- [ ] Thêm test framework (`vitest`/`jest` + `supertest`).
- [ ] Thêm `.editorconfig` và quy định UTF-8 no BOM.
- [ ] Thêm migration strategy (thay vì SQL thủ công rời rạc).
- [ ] Tách config theo môi trường (`dev/staging/prod`).
- [ ] Viết runbook vận hành (startup, backup, rollback).

## 9. Kết luận
Project đã vượt mức prototype và đang ở ngưỡng cần chuẩn hóa thành production-grade server.  
Ưu tiên cao nhất là **tái cấu trúc module + test + hardening bảo mật**, sau đó mới mở rộng tính năng nâng cao.
