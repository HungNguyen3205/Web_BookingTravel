# DNDRIVERGUIDE — Next.js

Phiên bản mới của website đặt tour và hệ thống quản trị: **Next.js 16 (App Router) + TypeScript + Drizzle ORM + PostgreSQL**.

## Chạy local

Không cần cài PostgreSQL: khi không có `DATABASE_URL`, ứng dụng dùng **PGlite** (PostgreSQL thật biên dịch sang WASM), dữ liệu nằm trong `data/pglite/`.

```bash
cp .env.example .env            # điền ADMIN_PASSWORD (≥ 12 ký tự)
npm install
npm run db:setup                # tạo bảng + dữ liệu mặc định + tài khoản admin đầu tiên
npm run dev                     # http://localhost:3000
```

> PGlite chỉ cho **một** tiến trình mở database. Tắt `npm run dev` trước khi chạy các lệnh `db:*`.

## Lệnh database

| Lệnh | Việc làm |
|---|---|
| `npm run db:generate` | Sinh file migration SQL mới sau khi sửa `src/db/schema.ts` |
| `npm run db:migrate` | Áp các migration chưa chạy |
| `npm run db:seed` | Thêm dữ liệu mặc định vào bảng còn trống (chạy lại an toàn) |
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
src/app/admin/          Cổng quản trị: login, (panel)/ tổng quan, tour, khách đăng ký, nhân viên…
src/lib/auth/           Mật khẩu, phiên đăng nhập, DAL (requirePage / requireAction), quyền theo vai trò
src/lib/admin/          Truy vấn & quy tắc nghiệp vụ admin (bảng tour & lượt đăng ký, tài chính theo tháng, CRM)
src/components/admin/   UI admin dùng chung (ui.tsx, entity-form.tsx: form giữ dữ liệu khi lỗi + nút xóa có xác nhận)
src/app/api/health      Kiểm tra server + database
drizzle/                Migration SQL (commit vào git)
scripts/                migrate, seed, set-password
```

## Triển khai lên cPanel (danangdriverguide.com)

Code nằm ở `~/danangdriverguide` trên server; app trong **Setup Node.js App**: Node 22, Application root `danangdriverguide`,
Application URL `danangdriverguide.com`, startup file `.next/standalone/server.js`. Biến môi trường để trong `.env`
(`DATABASE_URL`, `SITE_URL`, `SECURE_COOKIE=true`, `ADMIN_USER`, `ADMIN_PASSWORD`).

Lần đầu và mỗi lần cập nhật:

```bash
cd ~/danangdriverguide && bash deploy.sh
```

`deploy.sh` kéo code, `npm ci`, build bằng webpack trong một tiến trình (hosting chia sẻ giới hạn số luồng, không chạy được Turbopack),
gom file tĩnh vào `.next/standalone`, chạy migrate + seed rồi khởi động lại app. Log ghi vào `deploy.log`.
Kiểm tra sức khỏe: `GET /api/health` (trả `{"ok":true,...}`).
