# Kế Hoạch Nâng Cấp Giao Diện Admin Server

## Mục tiêu
- Nâng UI từ mức "đủ dùng" lên "hiện đại, rõ ràng, nhất quán".
- Tăng tốc thao tác quản trị: ít click hơn, dễ quan sát trạng thái hơn.
- Ưu tiên giao diện tiếng Việt có dấu đầy đủ, không lỗi font.

## Nguyên tắc thiết kế
1. Bố cục rõ 3 lớp: `Sidebar` (điều hướng) + `Topbar` (hành động nhanh) + `Content`.
2. Dữ liệu quan trọng hiển thị theo thứ tự ưu tiên: cảnh báo trước, chi tiết sau.
3. Thành phần nhất quán: button, input, table, badge, modal dùng chung 1 style token.
4. Tối ưu cho màn hình desktop Full HD trước, sau đó responsive cho laptop nhỏ.

## Design System đề xuất
- Typography:
  - Font: `Be Vietnam Pro` hoặc `Inter` (fallback `Segoe UI`).
  - Scale: 12 / 14 / 16 / 20 / 28.
- Color tokens:
  - `--bg-main`, `--bg-card`, `--text-primary`, `--text-muted`
  - `--brand`, `--brand-strong`, `--success`, `--warning`, `--danger`
- Radius:
  - 10px cho input/button, 14px cho card, 18px cho modal.
- Shadow:
  - 1 lớp nhẹ cho card, 2 lớp cho modal/popover.

## Các màn hình cần nâng cấp

### 1) Đăng nhập
- Hero panel bên trái (logo + mô tả hệ thống).
- Card đăng nhập bên phải (username/password + trạng thái kết nối server).
- Hiển thị lỗi rõ ràng theo field + thông báo tổng.

### 2) Tổng quan
- Header mới: tiêu đề + hành động nhanh + bộ lọc thời gian.
- KPI card: phần mềm, người dùng, tải thành công, tải bị chặn, yêu cầu chờ duyệt.
- Vùng cảnh báo: giới hạn tải gần vượt, maintenance đang bật.
- Biểu đồ: tải theo ngày, top phần mềm theo lượt tải.

### 3) Phần mềm & phiên bản
- Danh sách dạng card (grid), mỗi card có:
  - Tên, icon chuẩn, dung lượng, phiên bản mới nhất, lượt tải.
  - Badge trạng thái lưu trữ (`local`, `onedrive`, `url`).
  - Nút "Xem chi tiết".
- Popup chi tiết phần mềm:
  - Tab `Thông tin`, `Phiên bản`, `Phân quyền`, `Lịch sử tải`.
- Popup thêm phần mềm:
  - Form có validate realtime + gợi ý `silent command`.

### 4) Người dùng & quyền tải
- Table nâng cấp: filter theo role/phòng ban/trạng thái.
- Drawer chỉnh quyền nhanh theo user.
- Hiển thị ma trận quyền dễ đọc (view/download/limit/ngày).
- Lịch sử thay đổi quyền ngay trong trang user.

### 5) Kho bộ cài (files/folders)
- 2 panel: cây thư mục trái + danh sách file phải.
- Hỗ trợ breadcrumb điều hướng thư mục.
- Bulk actions: upload nhiều file, xóa file, copy đường dẫn.
- Chip hiển thị checksum và trạng thái xác minh.

## Tính năng UX nên bổ sung
1. Sticky sidebar có nút thu gọn/mở rộng.
2. Command bar (`Ctrl+K`) cho thao tác nhanh.
3. Toast notification thống nhất (success/warning/error).
4. Skeleton loading thay cho spinner toàn trang.
5. Empty state có hướng dẫn hành động.

## Kế hoạch triển khai UI (2 tuần)

### Giai đoạn A (3 ngày)
- [x] Chuẩn hóa design tokens + component base (button, input, badge, modal, table).
- [x] Refactor sidebar + topbar + footer đồng bộ.

### Giai đoạn B (4 ngày)
- [x] Làm lại trang Tổng quan + Phần mềm & phiên bản.
- [ ] Hoàn thiện popup chi tiết/thêm mới phần mềm.

### Giai đoạn C (3 ngày)
- [x] Làm lại trang Người dùng & quyền tải.
- [x] Nâng cấp trang Kho bộ cài (tree + list + actions).

### Giai đoạn D (2 ngày)
- [x] Polish animation nhẹ, dark-overlay modal, responsive.
- [x] QA giao diện + sửa lỗi font tiếng Việt.

## Checklist nghiệm thu UI
- [ ] Không còn chuỗi tiếng Việt lỗi dấu.
- [ ] Sidebar cố định, có thể thu gọn.
- [ ] Các popup có validate và thông báo lỗi rõ ràng.
- [ ] Màn hình 1366x768 hiển thị đủ chức năng chính.
- [ ] Không vỡ layout ở zoom 125%.
- [ ] Màu sắc nhất quán, độ tương phản đạt mức đọc tốt.

## Ghi chú kỹ thuật
- Luôn lưu file frontend dưới `UTF-8` (không BOM).
- Thêm test UI smoke tối thiểu cho luồng:
  - Login -> vào dashboard.
  - Mở popup thêm phần mềm.
  - Mở popup chi tiết phần mềm.
  - Cập nhật quyền user.
