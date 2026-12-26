# DANAVA Blog Studio — hướng dẫn sử dụng và cài đặt

Blog Studio là phần viết, dàn trang và quản lý bài viết nằm trong trang quản trị: **`/admin/blog`**. Một hệ thống phục vụ nhiều khách hàng; mỗi khách hàng có nhiều website; mỗi website có bài viết, ảnh, kiểu chữ, màu và quyền riêng.

- **Người viết và người duyệt bài**: đọc phần A.
- **Người cài đặt và vận hành**: đọc phần B.
- **Lập trình viên của website khác muốn lấy bài về**: đọc [blog-api.md](blog-api.md).

---

# Phần A. Dùng hằng ngày

## 1. Viết một bài

1. Mở **Quản trị → Blog Studio**. Nếu bạn phụ trách nhiều website, chọn ở ô **Website đang làm việc**.
2. Bấm **+ Viết bài mới** để vào thẳng trang viết. Muốn có bố cục sẵn, bấm **Mẫu** trên thanh công cụ (bài kiến thức SEO, bài hướng dẫn, bài sự kiện / giới thiệu dịch vụ).
3. Nhập **Tiêu đề bài viết** ở ô lớn trên cùng. Tiêu đề là ô riêng, không lẫn vào nội dung.
4. Nhập **Mô tả ngắn** nếu cần. Mô tả hiện ở danh sách bài.
5. Viết ở phần **Nội dung bài viết**. Có ba cách thêm khối (ảnh, tiêu đề phụ, bảng, hộp lưu ý, nút liên hệ…):
   - bấm nút trên thanh công cụ;
   - bấm dấu **+** nằm giữa hai khối: khối mới vào đúng chỗ đó;
   - gõ **/** ở một dòng rồi gõ tên khối, ví dụ `/bang`, `/luu y`.
6. Dùng bảng bên phải (bấm mũi tên để ẩn vào mép, bấm **Trợ lý AI** hoặc **Bài & SEO** ở mép để mở lại; trên điện thoại là nút **AI & SEO**) để chọn **Ảnh đại diện**, danh mục, thẻ, tác giả và phần **Hiển thị trên Google**.
7. Bấm **Xem trước** để xem bản máy tính và điện thoại.
8. Bấm **Gửi duyệt** (người viết) hoặc **Xuất bản** (người duyệt).

Có thể dán từ Word, Google Docs hoặc công cụ AI: tiêu đề phụ, danh sách, chữ đậm và bảng được giữ, định dạng thừa bị bỏ. Ảnh trong tệp Word thường không đi theo khi dán; chỗ đó trở thành một ô trống để bạn chọn ảnh.

### Bài được lưu thế nào

Bài tự lưu sau khi bạn ngừng gõ một lát. Góc trên cho biết trạng thái:

| Trạng thái | Nghĩa là |
|---|---|
| Đang lưu | Đang gửi lên máy chủ |
| Đã lưu | Máy chủ đã xác nhận |
| Chưa lưu được | Mất mạng hoặc lỗi. Bản đang viết được giữ tạm trên trình duyệt; bấm **Thử lại** |

Nút **Lưu nháp** lưu ngay và giữ thêm một phiên bản trong lịch sử. Nếu lỡ đóng trang khi chưa lưu được, lần mở sau trên cùng trình duyệt sẽ có nút **Khôi phục**.

Nếu hai người (hoặc hai tab) cùng sửa một bài, người lưu sau sẽ được hỏi: **Giữ bản của tôi**, **Lưu bản của tôi thành bài mới** hay **Tải bản mới**. Không bản nào bị ghi đè âm thầm.

## 2. Chèn ảnh đúng chỗ

Ảnh luôn vào vị trí bạn chọn, không tự dồn xuống cuối bài.

| Bạn làm | Ảnh nằm ở |
|---|---|
| Đặt con trỏ giữa một đoạn, bấm **Ảnh** | Đoạn được tách làm hai, ảnh nằm giữa, không mất chữ |
| Bấm **+** giữa hai khối → **Ảnh** | Đúng khoảng giữa hai khối đó |
| Đang bôi đen chữ, bấm **Ảnh** | Ngay sau phần bôi đen; chữ vẫn còn. Muốn thay chữ bằng ảnh thì đánh dấu ô **Thay đoạn chữ đang chọn bằng ảnh** |
| Kéo tệp ảnh từ máy vào bài | Chỗ có vạch chỉ dẫn |
| Dán ảnh (Ctrl+V) | Vị trí con trỏ |
| Chưa đặt con trỏ mà bấm **Ảnh** | Hệ thống hỏi bạn chọn vị trí trước |

Hộp **Chèn ảnh** ghi rõ ảnh sẽ nằm sau câu nào. Ảnh lấy từ máy, từ **Thư viện của website**, hoặc (chỉ với website này) từ **Kho ảnh & video** của quản trị. Chọn nhiều ảnh thì thứ tự giữ nguyên, kể cả khi ảnh sau tải xong trước. Có thể xếp thành nhóm 2 hoặc 3 cột.

Trong lúc ảnh đang tải, bạn cứ viết tiếp. Nếu tải lỗi, ngay tại chỗ ảnh có nút **Thử lại** và **Hủy**.

Bấm vào ảnh để:

- **Đổi ảnh**: giữ nguyên vị trí, chú thích, cỡ và canh lề;
- canh trái / giữa / phải, đổi độ rộng, cắt theo tỷ lệ và chọn phần ảnh giữ lại;
- chuyển lên, chuyển xuống, nhân đôi, xóa; hoặc kéo ảnh tới chỗ khác;
- viết **chú thích** (hiện dưới ảnh) và **mô tả ảnh** (cho người khiếm thị và Google).

Mọi thao tác đều **Hoàn tác** và **Làm lại** được. **Ảnh đại diện** chỉ hiện ở danh sách bài và khi chia sẻ, không tự chèn vào nội dung.

Nhận ảnh JPG, PNG, WebP, AVIF, GIF, tối đa 20 MB mỗi ảnh. Ảnh động GIF chỉ còn khung hình đầu.

## 3. Nhờ AI viết và sửa

Mở mục **AI** trên thanh công cụ. Nhập ít nhất **Chủ đề**; nên dán thông tin đúng vào **Tài liệu nguồn**.

- **Viết mới**: dàn ý, bản nháp, gợi ý tiêu đề, mở bài, lời kêu gọi hành động.
- **Sửa chữ có sẵn**: rút ngắn, viết lại rõ hơn, sửa chính tả. Nếu đang bôi đen, AI chỉ xử lý đoạn đó.
- **Ảnh và SEO**: gợi ý vị trí ảnh trong từng mục, gợi ý tiêu đề và mô tả SEO.

Kết quả luôn là **đề xuất**. Bài chỉ đổi khi bạn bấm **Chèn tại vị trí chọn**, **Thay đoạn đã chọn** hoặc **Thay toàn bộ nội dung**. Nếu đoạn gốc đã bị sửa trong lúc AI chạy, nút thay bị khóa. AI không tự đăng bài, đổi tiêu đề hay dời ảnh.

Chỗ thiếu dữ kiện được yêu cầu ghi `[cần xác minh: …]`. Hãy điền hoặc xóa trước khi đăng: hệ thống sẽ nhắc nếu còn sót. AI vẫn có thể sai, nên luôn đọc lại.

## 4. Duyệt, đăng và gỡ

| Trạng thái | Nghĩa là |
|---|---|
| Nháp | Chỉ người trong website thấy |
| Chờ duyệt | Người viết đã gửi, chờ người có quyền xuất bản |
| Đã xuất bản | Khách xem được |
| Lưu trữ | Cất đi, không còn trên website |

- Sửa một bài đang đăng **không** đổi bản khách đang xem. Khi xong, bấm **Cập nhật bài đăng**.
- Trước khi đăng, hệ thống nhắc nếu còn ô ảnh trống, ảnh thiếu mô tả, nút liên hệ thiếu đường dẫn hoặc chữ `[cần xác minh…]`. Bạn có thể quay lại sửa hoặc vẫn đăng.
- Đổi **Đường dẫn bài** của bài đang đăng: sau khi cập nhật, địa chỉ cũ dẫn sang địa chỉ mới.

Nút **⋯** có: lịch sử phiên bản và khôi phục, tải HTML, lưu thành mẫu, sao chép sang website khác, gỡ bài, lưu trữ, xóa hẳn (chỉ với bài đã lưu trữ). Bài sao chép là bài độc lập: sửa một bên không ảnh hưởng bên kia.

## 5. Bài viết trên website này

Bài xuất bản cho website của ứng dụng này tự hiện ở mục **Tất cả bài viết** trên trang chủ và ở trang `/blog`, cùng với các bài cũ. Bài viết bằng tiếng Việt; trang tiếng Anh và tiếng Hàn dùng bản dịch tự động.

Các bài viết theo kiểu cũ vẫn ở `/admin/blog/old`. Có thể chuyển từng bài sang Blog Studio: bài cũ tiếp tục hiện cho khách tới khi bạn xuất bản bài mới, lúc đó bài cũ được ẩn.

### Bản tiếng Anh và tiếng Hàn

Mỗi ngôn ngữ là một bản riêng: nội dung, tiêu đề Google, mô tả và địa chỉ đều sửa riêng, đăng riêng.

1. Mở bài tiếng Việt. Ngay trên phần soạn thảo có thanh ngôn ngữ.
2. Bấm **Tự dịch sang English + 한국어**. Máy tạo bản **nháp** cho từng ngôn ngữ còn thiếu: nội dung, chú thích ảnh, danh mục, thẻ, địa chỉ và phần Google; ảnh, bảng, liên kết giữ đúng chỗ. Đọc lại, sửa, rồi xuất bản từng bản. Bản dịch đã có không bao giờ bị ghi đè.
   Không dùng AI thì bấm **+ Dịch tay** ở ngôn ngữ cần thêm: bản mới là bản sao của bài gốc để bạn tự thay chữ.
3. Trong danh sách bài, nhãn **EN**, **KO** mở thẳng bản đó. Nhãn xanh là đang đăng.

Khách đổi ngôn ngữ sẽ được đưa sang đúng địa chỉ của ngôn ngữ đó. Bài chưa có bản dịch vẫn hiện, bằng tiếng gốc kèm một dòng ghi chú. Gỡ bài gốc thì các bản dịch cũng được gỡ theo. Sửa bài gốc **không** tự sửa bản dịch.

## 6. Quyền

| Vai trò | Xem, viết, tải ảnh, dùng AI | Xuất bản, gỡ, xóa bài | Thương hiệu, khóa API, webhook | Thành viên, thêm website |
|---|---|---|---|---|
| Người viết | Có | Không | Không | Không |
| Người duyệt & xuất bản | Có | Có | Không | Không |
| Quản trị khách hàng | Có, mọi website của khách hàng | Có | Có | Có, trong khách hàng của mình |
| Quản trị hệ thống (vai trò **Quản trị**) | Có, mọi website | Có | Có | Có; chỉ vai trò này được thêm khách hàng |

Nhân viên hiện có quyền **Nội dung** (Quản lý, Marketing) mặc định là người duyệt & xuất bản của website này, không cần thêm lại.

Thêm khách hàng mới, ở tab **Khách hàng & thành viên**:

1. Tạo khách hàng, rồi thêm website kèm tên miền.
2. **+ Thêm thành viên**: tên đăng nhập, mật khẩu từ 12 ký tự, vai trò. Với thành viên thường, chọn quyền cho từng website.
3. Tài khoản mới chỉ mở được Blog Studio, không thấy booking hay khách hàng của phần tour.

Tab **Thương hiệu** đặt phông, màu, khoảng cách, kiểu nút, mục lục, danh mục, tên miền và hồ sơ cho AI. Tab **Kết nối website** tạo khóa API và webhook.

---

# Phần B. Cài đặt và vận hành

## 7. Cài và chạy

Cần Node.js 22 trở lên. Không cần cài PostgreSQL để chạy thử: khi `DATABASE_URL` trống, ứng dụng dùng PGlite.

```bash
cp .env.example .env     # điền ADMIN_PASSWORD, từ 12 ký tự
npm install
npm run db:setup         # tạo bảng (gồm migration 0016 của Blog Studio) và tài khoản đầu tiên
npm run dev              # http://localhost:3000/admin/blog
```

> **PGlite chỉ cho một tiến trình mở database.** Tắt `npm run dev` trước khi chạy `db:*`, `blog:*` hoặc build. Không tắt cưỡng bức tiến trình đang giữ database.

Khi chạy trên máy và cho website khác gọi API, đặt `SITE_URL=http://localhost:3000`, và thêm `BLOG_WEBHOOK_ALLOW_LOCAL=true` nếu muốn thử webhook. Đường dẫn ảnh trong API được tạo từ `SITE_URL`; để tên miền thật thì ảnh sẽ trỏ sang máy chủ thật.

### Dữ liệu mẫu

Lệnh dưới tạo 2 khách hàng, 3 website, 4 tài khoản, ảnh và bài viết. Tên đều có `[MẪU]`. Nên dùng một database riêng:

```bash
export PGLITE_DIR=./data/demo/pglite      # PowerShell: $env:PGLITE_DIR = "./data/demo/pglite"
npm run db:setup
npm run blog:demo                         # in tên đăng nhập và mật khẩu ngẫu nhiên
npm run dev
```

Xóa dữ liệu mẫu: `npm run blog:demo -- --remove`. Chạy lại lệnh sẽ thay toàn bộ dữ liệu mẫu cũ. Lệnh từ chối chạy khi `NODE_ENV=production`.

## 8. Biến môi trường

Mẫu đầy đủ ở [.env.example](../.env.example). Khóa thật chỉ đặt trong `.env` trên máy chủ hoặc `.env.local` trên máy cá nhân; hai tệp này không được đưa vào git.

| Biến | Mặc định | Dùng để |
|---|---|---|
| `SITE_URL` | địa chỉ của yêu cầu | Tạo đường dẫn ảnh tuyệt đối trong API và HTML xuất ra |
| `BLOG_STORAGE` | `local` | Nơi lưu ảnh mới: `local` hoặc `s3` |
| `BLOG_MEDIA_DIR` | thư mục `blog-media` cạnh `PGLITE_DIR` | Thư mục ảnh khi lưu trên máy chủ |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | vùng là `auto` | Kho ảnh tương thích S3 |
| `BLOG_AI_PROVIDER` | `gemini` nếu có `GEMINI_API_KEY` | `gemini`, `openai` hoặc `anthropic` |
| `BLOG_AI_KEY`, `BLOG_AI_MODEL`, `BLOG_AI_BASE_URL` | theo nhà cung cấp | Khóa, tên mô hình, địa chỉ API |
| `BLOG_AI_TIMEOUT_MS` | `90000` | Thời gian chờ tối đa |
| `BLOG_AI_DAILY_LIMIT` | `100` | Số lượt AI mỗi website trong 24 giờ |
| `BLOG_WEBHOOK_ALLOW_LOCAL` | tắt | `true` cho phép webhook tới `http://localhost`. **Chỉ dùng khi thử trên máy** |

### AI

Để dùng Trợ lý AI và **Tự dịch**, thêm `GEMINI_API_KEY=…` vào `.env.local` (máy của bạn) hoặc `.env` (máy chủ), rồi khởi động lại. Mỗi ngôn ngữ tự dịch tính một lượt AI.

| Nhà cung cấp | Cần đặt | Ghi chú |
|---|---|---|
| Google Gemini | `GEMINI_API_KEY`, hoặc `BLOG_AI_PROVIDER=gemini` và `BLOG_AI_KEY` | Tự dùng khóa dịch thuật sẵn có của website nếu không đặt gì thêm |
| Dịch vụ có API kiểu OpenAI | `BLOG_AI_PROVIDER=openai`, `BLOG_AI_KEY`, `BLOG_AI_MODEL`, `BLOG_AI_BASE_URL` | Bắt buộc đủ cả bốn. Địa chỉ là phần đứng trước `/chat/completions` |
| Anthropic | `BLOG_AI_PROVIDER=anthropic`, `BLOG_AI_KEY` hoặc `ANTHROPIC_API_KEY` | Mặc định `claude-opus-5-6`, mô hình này yêu cầu tài khoản lưu dữ liệu 30 ngày. Tài khoản không lưu dữ liệu: đặt `BLOG_AI_MODEL=claude-opus-5-5` |

Thiếu cấu hình thì mục AI báo rõ; viết, lưu và đăng bài vẫn bình thường. Khóa chỉ được đọc ở máy chủ. Nội dung gửi cho AI gồm đoạn cần xử lý, các ô bạn nhập và hồ sơ thương hiệu của đúng website đó.

### Kho ảnh

Mỗi ảnh tải lên được kiểm tra bằng nội dung thật, chuyển sang WebP và lưu hai cỡ: cỡ lớn (tối đa 2000 px) và cỡ nhỏ (rộng tối đa 760 px). Tệp gốc không được giữ.

- **Trên máy chủ (`local`)**: đặt thư mục **ngoài** thư mục code để triển khai không xóa mất. Với `PGLITE_DIR=/home/<user>/dndata/pglite`, ảnh tự nằm ở `/home/<user>/dndata/blog-media`. Nếu dùng `DATABASE_URL`, hãy đặt `BLOG_MEDIA_DIR` là đường dẫn tuyệt đối.
- **S3, Cloudflare R2, MinIO, DigitalOcean Spaces (`s3`)**: điền các biến `S3_*`. Bucket để **riêng tư**: ứng dụng đọc ảnh rồi trả cho khách, vì vậy ảnh bản nháp không bị lộ.

Đổi `BLOG_STORAGE` chỉ ảnh hưởng ảnh mới. Ảnh cũ vẫn được đọc từ nơi đã lưu, nên phải giữ cấu hình và dữ liệu của nơi cũ.

Ảnh chỉ công khai khi có bài **đang đăng** dùng tới. Khi gỡ bài, ảnh trở lại riêng tư; trình duyệt hoặc CDN đã lưu ảnh có thể còn hiện tối đa một ngày.

## 9. Kiểm thử

```bash
npm test                        # kiểm thử máy chủ và trình soạn thảo, database tạm
npm run test:e2e                # mở Chrome thật, máy chủ và database tạm
npm run test:e2e -- 7 7b        # chỉ các mục 7 và 7b
npm run typecheck && npm run lint
```

`test:e2e` cần Google Chrome đã cài và cổng 3457, 4457 đang trống. AI trong kiểm thử là máy chủ giả lập, không gọi dịch vụ thật.

### Danh sách nghiệm thu

Số thứ tự trùng với tên kiểm thử trong [tests/e2e/blog.e2e.ts](../tests/e2e/blog.e2e.ts). Các kiểm thử máy chủ nằm ở `tests/blog-*.test.ts`.

| # | Tiêu chí | Kiểm thử giao diện | Kiểm thử máy chủ / trình soạn thảo |
|---|---|---|---|
| 1 | Tiêu đề, mô tả, nội dung, ảnh đại diện còn nguyên sau khi tải lại | 1 | blog-api |
| 2 | Có A, B, C; chèn X và Y thành A → X → B → Y → C | 2 | blog-api, blog-editor |
| 3 | Chèn giữa đoạn không mất chữ và định dạng | 3, 3b | blog-editor |
| 4 | Hộp thư viện lấy mất con trỏ, ảnh vẫn vào chỗ đã chọn | 4, a | blog-editor |
| 5 | Nhiều ảnh tải xong lộn xộn, thứ tự vẫn đúng | 5 | blog-editor |
| 6 | Gõ thêm, xóa chỗ chờ, hoàn tác, chuyển bài trong lúc tải | 6 | blog-editor |
| 7 | Kéo ảnh từ cuối vào giữa, hoàn tác và làm lại | 7, 7b | blog-editor |
| 8 | Thay ảnh giữ vị trí; ảnh đại diện không đụng nội dung | 8 | blog-editor, blog-api |
| 9 | Xem trước, HTML xuất ra và website dùng API giữ đúng vị trí, chú thích, bảng, nút | 9, f | blog-api, blog-doc |
| 10 | AI chỉ sửa đoạn chọn; kết quả cũ không ghi đè | 10, 10b | blog-ai |
| 11 | Khách hàng A không truy cập được dữ liệu của B | d | blog-api |
| 12 | API công khai chỉ trả bài đã xuất bản | d, f | blog-api |
| 13 | Mất mạng: báo rõ và phục hồi được | 13 | blog-saver, blog-ai |
| 14 | Hai tab cùng sửa: phát hiện xung đột, tiếng Việt không lỗi | 14 | blog-saver, blog-api |

Các mục b (dán từ Word, Google Docs, Markdown), c (mẫu bài), e (trang quản trị) và g (điện thoại) là kiểm thử bổ sung.

## 10. Triển khai

Trên cPanel, chạy như mọi lần: `cd ~/danangdriverguide && bash deploy.sh`. Script sao lưu database, build rồi chạy migration; migration `0016_blog_studio.sql` được áp tự động. Migration này chỉ thêm bảng và vai trò mới, không sửa bài hay booking cũ. Nó tạo sẵn một khách hàng và một website là chính trang này.

Trước lần đầu:

1. Kiểm tra `.env` trên máy chủ có `SITE_URL` và `PGLITE_DIR` (hoặc `DATABASE_URL` cùng `BLOG_MEDIA_DIR`) là đường dẫn tuyệt đối.
2. Thêm biến AI nếu muốn. Đổi `.env` xong cần chạy lại `deploy.sh`, vì script chép tệp này vào bản chạy.
3. Kiểm tra dung lượng còn trống: ảnh tải lên chiếm chỗ của hosting.

Sau khi triển khai: đăng nhập, mở `/admin/blog`, tạo một bài nháp có ảnh, xem trước rồi xóa bài thử.

## 11. Sao lưu và khôi phục

Cần giữ **cả hai phần**: database (bài, lịch sử, quyền) và thư mục ảnh `blog-media`. Thiếu một phần thì bài mất ảnh hoặc ảnh không còn bài.

| Lệnh | Việc làm |
|---|---|
| `npm run blog:backup` | Tạo một thư mục mới trong `tmp/blog-backups`, gồm database và ảnh. **Tắt website trước** |
| `npm run blog:backup -- --to <thư mục>` | Như trên, lưu vào nơi bạn chọn |
| `npm run blog:backup -- --photos-only` | Chỉ ảnh; website vẫn chạy được |
| `npm run blog:backup -- restore <thư mục>` | Khôi phục khi chưa có dữ liệu |
| `npm run blog:backup -- restore <thư mục> --replace` | Thay dữ liệu hiện tại; dữ liệu cũ được đổi tên và giữ lại |

Khi khôi phục, script kiểm tra tệp và mở thử database trước khi thay. Tắt website trước khi khôi phục; nếu bản sao lưu cũ hơn mã nguồn, chạy tiếp `npm run db:migrate`.

Script **không** sao lưu tệp `.env`, ảnh trên S3 và database PostgreSQL. Với PostgreSQL, dùng `pg_dump` rồi thêm `--photos-only` để lấy ảnh. Với S3, bật sao lưu hoặc versioning ở nhà cung cấp.

Mỗi lần triển khai, `deploy.sh` tự giữ một bản database nén và, nếu hosting cho phép, một bản ảnh `blog-media-auto-…`. Các bản này nằm **cùng máy chủ**, nên không thay được bản sao lưu cất ở máy khác. Bản sao lưu chứa mật khẩu đã băm và mã ký webhook: cất ở nơi riêng tư. Nên thử khôi phục định kỳ vào một thư mục khác.

## 12. Phần mềm nguồn mở và phần trả phí

| Thư viện | Giấy phép | Dùng cho |
|---|---|---|
| Tiptap 3 (`@tiptap/react`, `starter-kit`, `extension-table`, `pm`) và ProseMirror | MIT | Trình soạn thảo |
| sharp | Apache-2.0 | Xử lý ảnh |
| Drizzle ORM, PGlite, zod, Next.js, React | Nguồn mở | Nền tảng của ứng dụng |

**Không dùng** phần trả phí nào của Tiptap: Tiptap Cloud, cộng tác thời gian thực, bình luận, lịch sử phiên bản, AI hay chuyển đổi DOCX của họ. Lịch sử, khóa phiên bản, AI, kéo thả khối, menu “/” và phần dán từ Word ở đây là mã của dự án. Vì vậy không cần tài khoản hay khóa Tiptap. Dịch vụ AI và kho S3 do bạn chọn thì có thể tính phí.

## 13. Giới hạn hiện tại

- **Không cùng gõ thời gian thực.** Hai người sửa một bài sẽ được hỏi cách xử lý khi lưu.
- **AI phụ thuộc khóa và hạn mức của nhà cung cấp.** Kiểm thử tự động dùng máy chủ giả lập; hãy thử một lượt thật sau khi điền khóa.
- **S3**: chữ ký được đối chiếu với ví dụ của AWS. Hãy tải thử một ảnh trên bucket thật trước khi dùng chính thức.
- **Phông chữ**: trang quản trị chỉ tải sẵn Roboto. Chọn Be Vietnam Pro, Inter hoặc Lora thì bản xem trước có thể hiện phông thay thế; website nhận bài phải tự tải phông đó.
- **Mỗi bài một ngôn ngữ.** Blog Studio không quản lý bản dịch theo cặp.
- **Đổi thương hiệu, tên miền hoặc danh mục không gửi webhook.** Website khác nhận kiểu mới khi hết bộ nhớ đệm.
- **Không có lịch hẹn giờ đăng, bình luận, thống kê lượt xem.**
- **Giới hạn 300 yêu cầu/phút của API** được đếm trong từng tiến trình máy chủ và về 0 khi khởi động lại.
- **Tạm dừng một khách hàng hay website** chưa có nút trong giao diện.

## 10 bài viết có sẵn (`content/blog/`)

Mỗi bài là một file Markdown. Đưa lên một website đang chạy:

1. Vào **Blog Studio → Kết nối website**, tạo khóa API có quyền viết bài, tải ảnh và xuất bản.
2. Kiểm tra trước, không đăng gì: `npm run blog:articles -- --url https://ten-mien`
3. Đăng: đặt biến môi trường `BLOG_API_KEY` bằng khóa vừa tạo, rồi chạy lại lệnh trên với `--publish`.
4. Thu hồi khóa sau khi đăng xong.

Bản tiếng Anh nằm ở `content/blog/en/`, tiếng Hàn ở `content/blog/ko/`, ghép với bài gốc theo hai số đầu tên file. Các file này chỉ có chữ: ảnh lấy theo thứ tự từ bài gốc (`![chú thích|mô tả ảnh]`), liên kết viết gọn `(blog:02)`, `(tour:bana)`. Lệnh trên đăng cả ba ngôn ngữ. Bản tiếng Hàn nên được người Hàn đọc lại trước khi đăng lên website thật.

Bài đã có trên website được giữ nguyên, nên chạy lại không ghi đè phần đã sửa trong trang quản trị. Muốn thay bằng nội dung trong file thì thêm `--update`.
Ảnh lấy từ Kho ảnh của chính website đó, theo mã ảnh ghi trong file.
