# Ke hoach trien khai tinh nang link tai tam + QR

## Muc tieu
- Tao link tai bo cai co thoi han (TTL) de gui cho nguoi ngoai he thong.
- Moi link co gioi han so luot tai va co the revoke ngay.
- Ho tro tao ma QR tu link de chia se nhanh.
- Ghi log day du su kien truy cap/tai de audit.

## Pham vi V1
1. Backend:
- Tao bang `DownloadShareLinks` va `DownloadShareLinkEvents`.
- API admin:
  - `POST /api/admin/share-links`: tao link tam.
  - `GET /api/admin/share-links`: xem danh sach link.
  - `POST /api/admin/share-links/:shareId/revoke`: khoa link ngay.
- Endpoint cong khai:
  - `GET /share/download/:token`: tai file bang token (khong can login).
- Kiem tra:
  - Het han, bi revoke, qua so luot tai, file khong ton tai.

2. UI admin:
- Them panel "Link chia se tai tam" trong tab `Duyet tai`.
- Form tao link:
  - Chon phan mem
  - TTL (phut)
  - Gioi han luot tai
  - Ghi chu
- Danh sach link:
  - Trang thai, han su dung, da dung/toi da, copy link, xem QR, revoke.

3. Bao mat/co so:
- Token ngau nhien dai, chi luu hash trong DB.
- Khong luu plain token trong DB.
- Log moi lan truy cap vao bang event.

## Nang cap sau V1
- Password cho link chia se.
- Gioi han IP/domain.
- Landing page xac nhan truoc khi tai.
- Signed URL mot lan (single-use strict).
- Chinh sach theo phong ban/nguoi tao.

## Trinh tu thuc hien
1. Bo sung schema + auto migration trong startup.
2. Viet service ham tao/list/revoke/resolve share link.
3. Mo route admin + route tai cong khai.
4. Cap nhat admin UI (form + bang + popup QR).
5. Test luong:
   - Tao link -> tai duoc.
   - Het han/qua luot/revoke -> bi chan.
   - File bi xoa -> bao loi ro rang.

## Tieu chi hoan thanh V1
- Tao duoc link + QR.
- Tai duoc file neu con hieu luc.
- Revoke hoat dong ngay.
- Audit event du thong tin co ban.
