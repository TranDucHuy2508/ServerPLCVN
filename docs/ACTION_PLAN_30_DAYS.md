# Action Plan 30 Ngày - `installer-server`

## Trạng thái hiện tại (đánh dấu tiến độ)
- [x] Tuần 1: Chuẩn hóa nền tảng cơ bản (`eslint`, `prettier`, `.editorconfig`, smoke test).
- [x] Tuần 1: Bổ sung `requestId`, request logging, rate-limit login/download.
- [x] Tuần 1-2: Tách module `auth`.
- [x] Tuần 2: Tách module `software`.
- [x] Tuần 2: Tách module `files`.
- [x] Tuần 2: Tách module `users-permissions` (users + permissions + download requests).
- [x] Tuần 1: Validation đầu vào cho nhóm API trọng yếu (auth, software, user, permissions).
- [ ] Tuần 2: Tách nốt `departments`, `maintenance`, `audit`, `stats`.
- [ ] Tuần 3: Integration test nghiệp vụ (permission matrix, maintenance blocking, request/approve).
- [ ] Tuần 4: Runbook vận hành + backup/restore + checklist UAT.

Ngày cập nhật: 2026-03-12
Trạng thái: Tạm ngưng theo yêu cầu để chuyển ưu tiên sang nâng cấp giao diện.

---

## Mục tiêu
- Nâng chất lượng từ mức "chạy được" lên "production-ready".
- Giảm rủi ro khi mở rộng tính năng.
- Chuẩn hóa vận hành, bảo mật, kiểm thử và kiến trúc.

## KPI tổng trong 30 ngày
- 70% API quan trọng có test tự động.
- 100% endpoint admin có auth/role guard + validation.
- Tách tối thiểu 4 module khỏi `src/index.js`.
- Có quy trình deploy + rollback + backup rõ ràng.

---

## Tuần 1 (Ngày 1-7): Ổn định nền tảng
### Deliverables
1. Chuẩn hóa coding standards.
2. Bổ sung validation và error format thống nhất.
3. Thiết lập test framework + smoke tests.

### Definition of Done
- `npm run lint` pass.
- `npm test` pass cho smoke suite.
- Error response schema thống nhất toàn hệ thống.

---

## Tuần 2 (Ngày 8-14): Tái cấu trúc kiến trúc
### Deliverables
1. Tách module từ `index.js`.
2. Tách `route -> controller -> service -> repository`.

### Definition of Done
- `index.js` giảm ít nhất 50% LOC.
- Endpoint behavior không đổi (qua smoke/integration tests).

---

## Tuần 3 (Ngày 15-21): Hardening bảo mật + nghiệp vụ
### Deliverables
1. Bảo mật API nâng cao.
2. Ổn định workflow/policy/audit.

### Definition of Done
- Có rate limit hoạt động.
- Có audit log cho thay đổi cấu hình chính.
- Integration tests pass.

---

## Tuần 4 (Ngày 22-30): Vận hành production
### Deliverables
1. Runbook vận hành.
2. Backup/restore cơ bản.
3. Dashboard theo dõi lỗi/tải.

### Definition of Done
- Có tài liệu runbook hoàn chỉnh.
- Backup job chạy thành công.
- UAT sign-off.

---

## Backlog sau 30 ngày
1. Notification center (email/telegram/webhook).
2. Job queue cho checksum verify định kỳ.
3. Export audit/requests ra CSV.
4. Multi-tenant / nhiều site server.
5. API versioning `/api/v1`.
