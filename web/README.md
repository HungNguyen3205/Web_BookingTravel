# DNDRIVERGUIDE — Next.js

Phiên bản mới của website đặt tour và hệ thống quản trị: **Next.js 16 (App Router) + TypeScript + Drizzle ORM + PostgreSQL**.
Ứng dụng cũ (`../server.mjs`, `../public/`) vẫn chạy song song cho tới khi chuyển đổi xong.

## Chạy local

Không cần cài PostgreSQL: khi không có `DATABASE_URL`, ứng dụng dùng **PGlite** (PostgreSQL thật biên dịch sang WASM), dữ liệu nằm trong `data/pglite/`.

```bash
cp .env.example .env            # điền ADMIN_PASSWORD (≥ 12 ký tự)
npm install
npm run db:setup                # tạo bảng + dữ liệu mặc định + tài khoản admin đầu tiên
npm run db:import-legacy        # (tuỳ chọn) chép dữ liệu từ ../data/travel.db
npm run dev                     # http://localhost:3000
```

> PGlite chỉ cho **một** tiến trình mở database. Tắt `npm run dev` trước khi chạy các lệnh `db:*`.

## Lệnh database

| Lệnh | Việc làm |
|---|---|
| `npm run db:generate` | Sinh file migration SQL mới sau khi sửa `src/db/schema.ts` |
| `npm run db:migrate` | Áp các migration chưa chạy |
| `npm run db:seed` | Thêm dữ liệu mặc định vào bảng còn trống (chạy lại an toàn) |
| `npm run db:import-legacy` | Chép dữ liệu từ SQLite cũ, ghi đè theo id (chạy lại an toàn) |
| `npm run db:setup` | `migrate` + `seed` |

Quy trình thay đổi cấu trúc dữ liệu: sửa `src/db/schema.ts` → `npm run db:generate` → xem lại file SQL trong `drizzle/` → `npm run db:migrate` → commit cả schema lẫn migration.

## Cấu trúc

```
src/db/schema.ts        Toàn bộ bảng, enum, chỉ mục, quan hệ
src/db/index.ts         Kết nối: PostgreSQL (DATABASE_URL) hoặc PGlite
src/db/seed-data.ts     Danh mục tour/xe, lịch trình 5 ngày, cài đặt mặc định
src/lib/auth/password.ts  Băm mật khẩu scrypt — tương thích tài khoản cũ
src/app/[lang]/         Website khách: layout (font, SEO, hreflang), trang chủ, Server Action đặt chỗ
src/components/site/    Các phần giao diện (hero, tour, hành trình, form đặt chỗ, hiệu ứng)
src/lib/catalog.ts      Đọc danh mục cho website — cache 1 giờ, xoá cache bằng revalidateTag("catalog")
src/lib/booking.ts      Kiểm tra dữ liệu (zod) + tạo booking trong transaction
src/proxy.ts            "/" → "/vi" | "/en"; chặn sớm /admin khi chưa có cookie phiên
src/app/admin/          Cổng quản trị: login, (panel)/ dashboard, bookings, dispatch, drivers, vehicles
src/lib/auth/           Mật khẩu, phiên đăng nhập, DAL (requirePage / requireAction), quyền theo vai trò
src/lib/admin/          Truy vấn & quy tắc nghiệp vụ admin (trùng lịch tài xế/xe, tài chính theo tháng, CRM)
src/components/admin/   UI admin dùng chung (ui.tsx, entity-form.tsx: form giữ dữ liệu khi lỗi + nút xóa có xác nhận)
src/app/api/health      Kiểm tra server + database
drizzle/                Migration SQL (commit vào git)
scripts/                migrate, seed, import-legacy
```

## Triển khai lên VPS (Ubuntu)

1. **PostgreSQL**
   ```bash
   sudo apt install postgresql
   sudo -u postgres psql -c "CREATE USER dndriver WITH PASSWORD 'mat-khau-manh';"
   sudo -u postgres psql -c "CREATE DATABASE dndriverguide OWNER dndriver;"
   ```
2. **Node.js 22+**, rồi trên server:
   ```bash
   cp .env.example .env   # đặt DATABASE_URL, ADMIN_PASSWORD, SECURE_COOKIE=true
   npm ci
   npm run db:setup
   npm run build
   cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/
   ```
3. **Chạy nền** bằng systemd hoặc pm2: `PORT=3000 node .next/standalone/server.js` (nạp biến từ `.env`).
4. **Nginx + HTTPS** (Let's Encrypt) làm reverse proxy tới `127.0.0.1:3000`, giới hạn kích thước request.
5. **Sao lưu** hằng ngày: `pg_dump dndriverguide | gzip > backup-$(date +%F).sql.gz`, lưu ra ngoài VPS.
6. Giám sát: gọi `GET /api/health` (trả `{"ok":true,...}`).

## Tiến độ chuyển đổi

- [x] Khung Next.js + TypeScript, schema PostgreSQL, migration, seed, import dữ liệu cũ
- [x] Website khách (`/en`, `/vi`) + luồng đặt chỗ (Server Action → bảng `bookings` + tự tạo `customers`)
- [x] Đăng nhập (phiên lưu DB, cookie httpOnly, chống dò mật khẩu) & phân quyền theo vai trò
- [x] Admin: tổng quan, booking (lọc, tạo, sửa, lịch sử, xuất CSV), lịch điều phối (kiểm tra trùng lịch), tài xế, đội xe
- [x] Admin: khách hàng (CRM), bảng giá, tài chính (chi phí + khoản thu theo booking, tự tính trạng thái thanh toán), dịch vụ & lịch trình, nội dung web, cài đặt web, tài khoản & đổi mật khẩu
- [ ] Chuyển hẳn sang bản mới, gỡ ứng dụng cũ
