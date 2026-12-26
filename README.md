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
| `npm run db:seed` | Bổ sung dịch vụ mặc định còn thiếu; giữ nội dung đã sửa trong quản trị |
| `npm run db:setup` | `migrate` + `seed` |

Quy trình thay đổi cấu trúc dữ liệu: sửa `src/db/schema.ts` → `npm run db:generate` → xem lại file SQL trong `drizzle/` → `npm run db:migrate` → commit cả schema lẫn migration.

## Bộ tour khách hàng & Best selling Tour

- Migration `0002_customer_tour_catalog.sql` nhập 7 tour và 35 ngày/chặng từ nội dung khách cung cấp: 6N5Đ, 5N4Đ, 4N3Đ, 2N1Đ, city tour Đà Nẵng, Hội An buổi chiều và tour đồng quê. Chạy `npm run db:setup` trước khi khởi động bản mới (script deploy đã có bước này).
- Các mã tour cũ được giữ để bảo toàn liên kết booking. Migration giữ giá, trạng thái ẩn/hiện và ảnh riêng đã chọn; thay lịch trình các tour liên quan bằng nội dung mới. Sao lưu database trước khi nâng cấp.
- Trong **Quản trị → Tour → chọn tour**, bật **Hiển thị trong Best selling Tour**, đặt thứ tự hiển thị và lưu. Tour phải đang hiển thị trên website mới xuất hiện. Có thể thêm tour mới rồi đưa vào bộ sưu tập bằng cùng tùy chọn.
- Lịch trình quản trị hiển thị trên mọi trang chi tiết tour; dùng mỗi dòng cho một ngày hoặc một chặng. Ảnh chọn trong quản trị được ưu tiên. Sitemap tự lấy các tour đang hoạt động.
- Nội dung mẫu có bản EN/VI/KO. Quản trị hiện hỗ trợ EN/VI; nội dung EN đã chỉnh sẽ được dùng trên trang KO khi chưa có bản dịch tương ứng, tránh hiển thị bản dịch cũ.
- Giá, khách sạn và vé chưa được khách chốt: hiển thị báo giá riêng, không tự suy ra gói bao gồm tất cả.

## Cấu trúc

```
src/db/schema.ts        Toàn bộ bảng, enum, chỉ mục, quan hệ
src/db/index.ts         Kết nối: PostgreSQL (DATABASE_URL) hoặc PGlite
src/db/seed-data.ts     Danh mục tour/xe, lịch trình mẫu, cài đặt mặc định
src/lib/customer-tours.ts  Nội dung 7 tour khách cung cấp (EN/VI/KO)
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

## Blog Studio

Viết, dàn trang và quản lý bài viết cho nhiều website, tại `/admin/blog`. Bài của website này tự hiện ở trang chủ và `/blog`; website khác lấy bài qua API.

- [docs/blog-studio.md](docs/blog-studio.md): cách dùng, phân quyền, cấu hình AI và kho ảnh, kiểm thử, sao lưu.
- [docs/blog-api.md](docs/blog-api.md): API, webhook và cách nối website khác.
- [examples/](examples/): website mẫu bằng Node.js và PHP, HTML đã xuất.

| Lệnh | Việc làm |
|---|---|
| `npm run blog:demo` | Tạo dữ liệu mẫu `[MẪU]` (chỉ dùng cho database phát triển) |
| `npm run blog:backup` | Sao lưu database và ảnh blog |
| `npm run test:e2e` | Kiểm thử giao diện bằng Chrome |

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

## Giao diện sáng & trợ lý thiết kế tour

- EN / VI / KO dùng cùng nhận diện nền trắng ngà, xanh navy và vàng champagne; nội dung, ngôn ngữ và ưu tiên liên hệ vẫn theo thị trường.
- Trang chủ ưu tiên tour, có ô chia sẻ mong muốn mở trợ lý thiết kế hành trình. Widget nổi xoay logo sang avatar chào khách bằng CSS 3D, có thu gọn, đóng bằng Escape và hỗ trợ `prefers-reduced-motion`.
- Trợ lý là luồng hỏi đáp theo bước, không gọi AI và không giả lập nhân viên đang online. Chọn điểm đến → ngày, số khách, sở thích → xem bản phác thảo → hoàn thiện form booking thật. Không tự tạo đơn hoặc gửi tin nhắn.
- Ngôn ngữ HDV là yêu cầu chờ xác nhận. Các dịch vụ vé, lưu trú, visa và phương tiện nối chuyến dẫn tới kênh tư vấn; chưa có thanh toán/giữ chỗ tự động cho các dịch vụ này.
- Bản phác thảo chỉ lưu trong bộ nhớ của trang; `sessionStorage` chỉ ghi trạng thái ẩn lời chào. Avatar là nhân vật trợ lý hư cấu, không phải ảnh của anh Lâm.
- `SITE_URL` mặc định về `https://www.danangdriverguide.com`; URL localhost trong production cũng được thay bằng tên miền này để tránh sai canonical / hreflang / sitemap.

Kiểm tra: `npm test`, `npm run lint`, `npm run build`. Build tạo các kiểu route trước khi chạy `npm run typecheck` trên checkout mới.

Avatar: `public/images/travel-concierge.png`, tạo bằng công cụ sinh ảnh tích hợp. Prompt: “Transparent website travel-concierge avatar: a friendly fictional Vietnamese male local tour guide, neat dark hair, navy polo with champagne-gold collar trim, warm smile, natural welcoming wave, waist-up, bright studio lighting, polished 3D materials; no text, logo, watermark, headset or environment.” Logo gốc được giữ tại `public/images/logo.webp` và hiển thị riêng ở mặt trước hiệu ứng xoay.
