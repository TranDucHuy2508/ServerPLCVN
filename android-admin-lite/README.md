# Installer Admin Lite (Android)

App Android toi gian de quan ly he thong Installer Server, tap trung vao:
- Dang nhap admin
- Xem danh sach download requests
- Duyet request
- Tu choi request (co ly do)

Khong bao gom:
- Them/chinh sua/xoa phan mem
- Quan ly kho bo cai

## 1. Yeu cau
- Android Studio Ladybug+ (hoac moi hon)
- JDK 17
- Android SDK 35
- Installer Server dang chay (mac dinh `http://10.0.2.2:5050/` cho emulator)

## 2. Mo project
1. Mo Android Studio
2. `Open` thu muc: `installer-server/android-admin-lite`
3. Cho Gradle sync
4. Run app tren emulator/device

## 3. Cau hinh URL server
Man login co o `Server URL`.

Goi y:
- Android Emulator -> `http://10.0.2.2:5050/`
- May that cung LAN -> `http://<IP_SERVER_LAN>:5050/`

## 4. API app dang su dung
- `POST /api/auth/login`
- `GET /api/admin/download-requests?status=PENDING|APPROVED|REJECTED`
- `POST /api/admin/download-requests/:requestId/approve`
- `POST /api/admin/download-requests/:requestId/reject`

## 5. Scope hien tai
- Chi cho phep user role `ADMIN` dang nhap.
- Token va URL server duoc luu local (DataStore).

## 6. Nang cap tiep theo de xuat
- Them refresh token / timeout handling
- Push notification khi co request moi
- Search + filter theo username/softwareId
- Dark mode + multi-language
