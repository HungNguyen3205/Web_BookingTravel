# API Blog Studio — tài liệu cho lập trình viên website

Tài liệu này dành cho người lập trình website muốn hiện các bài viết soạn trong DANAVA Blog Studio. Website của bạn có thể viết bằng bất kỳ ngôn ngữ nào gọi được HTTP từ máy chủ.

Có hai cách:

| Cách | Khi nào dùng | Cập nhật khi sửa bài |
|---|---|---|
| **API** | Website có mã chạy phía máy chủ (Node.js, PHP, …) | Tự động |
| **HTML xuất ra** | Trang tĩnh, hoặc chỉ dán được HTML | Phải xuất và dán lại |

Mã mẫu chạy được: [Node.js](../examples/node-site/server.mjs) · [PHP](../examples/php/index.php) · [HTML đã xuất](../examples/exported-article.html)

## Bắt đầu nhanh

1. Người có quyền **Quản trị khách hàng** mở **Blog Studio → Thương hiệu**, điền tên miền và **Đường dẫn bài viết** đúng với website của bạn, ví dụ `/bai-viet/{slug}`. URL chuẩn và canonical được tạo từ hai ô này.
2. Vào **Kết nối website → Khóa API**, tạo khóa chỉ có quyền **Đọc bài đã xuất bản**. Khóa bắt đầu bằng `dbs_` và chỉ hiện một lần.
3. Đặt khóa trong biến môi trường **ở máy chủ** của website.
4. Gọi thử:

```bash
curl -H "Authorization: Bearer $DANAVA_API_KEY" "https://<máy-chủ-blog-studio>/api/v1/articles?perPage=5"
```

> **Không đưa khóa vào JavaScript chạy trên trình duyệt.** Ai xem mã trang cũng lấy được. API không bật CORS, vì được thiết kế để gọi từ máy chủ tới máy chủ. Nếu lộ khóa, bấm **Thu hồi**: khóa mất hiệu lực ngay.

### Cần có gì ở website của bạn

- Mã chạy phía máy chủ gọi được HTTPS ra ngoài. Không cần cài thư viện nào của Blog Studio.
- Một trang danh sách và một trang chi tiết.
- Nên có: bộ nhớ đệm, chuyển hướng 301 và sitemap.
- Tùy chọn: một địa chỉ `https://` công khai nhận webhook.
- Phông chữ web, nếu thương hiệu chọn phông không có sẵn trên máy khách (Roboto, Be Vietnam Pro, Inter, Lora). Phải là bản có tiếng Việt.

## Quy ước chung

- Địa chỉ gốc: `https://<máy-chủ-blog-studio>/api/v1`
- Mọi yêu cầu cần header `Authorization: Bearer dbs_…`. Một khóa chỉ thuộc **một** website, nên không có tham số chọn website.
- Dữ liệu là JSON, UTF-8. Thời gian theo ISO 8601, giờ UTC.
- Tối đa 300 yêu cầu mỗi phút cho mỗi khóa.

### Quyền của khóa

| Quyền | Cho phép |
|---|---|
| `content:read` | Các địa chỉ đọc nội dung công khai |
| `articles:write` | Xem bản nháp, tạo, sửa, gửi duyệt qua `/manage` |
| `media:write` | Tải ảnh lên |
| `articles:publish` | Xuất bản và gỡ bài |

Chỉ cấp quyền cần dùng. Website chỉ hiện bài thì một quyền `content:read` là đủ.

### Lỗi

```json
{ "error": { "code": "not_found", "message": "Không có bài đã xuất bản với địa chỉ này." } }
```

Dựa vào `code`, đừng dựa vào `message`, vì câu chữ có thể đổi.

| HTTP | `code` | Ý nghĩa |
|---|---|---|
| 400 | `bad_json` | Thân yêu cầu không phải JSON |
| 401 | `unauthorized` | Thiếu khóa, khóa sai, đã thu hồi, hoặc website đang tạm dừng |
| 403 | `missing_scope` | Khóa không có quyền cần thiết |
| 403 | `forbidden` | Thao tác vượt quá quyền của khóa |
| 404 | `not_found` | Không có, chưa xuất bản, hoặc thuộc website khác |
| 409 | `version_conflict` | Bài đã đổi; kèm `version`, `updatedAt`, `updatedBy` mới nhất |
| 409 | `bad_status`, `archived` | Trạng thái bài không cho phép thao tác |
| 413 | `too_large` | Ảnh trên 20 MB hoặc nội dung quá dài |
| 415 | `bad_image` | Tệp không phải ảnh hợp lệ |
| 422 | `invalid`, `no_file` | Thiếu hoặc sai dữ liệu |
| 422 | `bad_asset` | Ảnh đại diện hoặc ảnh chia sẻ không thuộc website này |
| 422 | `slug_taken` | Đường dẫn đã dùng cho bài khác |
| 422 | `not_ready` | Bài chưa có tiêu đề hoặc nội dung |
| 422 | `needs_confirm` | Có cảnh báo; xem `warnings`, gửi lại với `confirm: true` nếu chấp nhận |
| 429 | `rate_limited` | Quá 300 yêu cầu/phút |
| 500 | `server_error` | Lỗi máy chủ; thử lại sau |

Khi API lỗi, website nên hiện bản đã lưu đệm thay vì trang trống.

## Đọc nội dung (`content:read`)

Các địa chỉ này chỉ trả nội dung **đã xuất bản**. Sửa nháp trên một bài đang đăng không làm đổi kết quả cho tới khi bài được cập nhật.

### `GET /articles`

| Tham số | Mặc định | |
|---|---|---|
| `page` | 1 | |
| `perPage` | 20 | Tối đa 100 |
| `category` | | Đúng nguyên tên danh mục |
| `tag` | | Đúng nguyên tên thẻ |
| `q` | | Tìm trong tiêu đề |

Bài xuất bản lần đầu gần nhất đứng trước.

```json
{
  "items": [
    {
      "id": "…",
      "slug": "chuan-bi-ky-nghi-bien",
      "url": "https://ten-mien.com/bai-viet/chuan-bi-ky-nghi-bien",
      "title": "Chuẩn bị gì cho kỳ nghỉ biển",
      "excerpt": "…",
      "category": "Kinh nghiệm",
      "tags": ["biển"],
      "author": null,
      "publishedAt": "2026-12-20T02:00:00.000Z",
      "updatedAt": "2026-12-22T03:15:00.000Z",
      "contentVersion": 7,
      "cover": {
        "id": "…",
        "url": "https://<máy-chủ>/blog-media/<id>/lg.webp",
        "smallUrl": "https://<máy-chủ>/blog-media/<id>/sm.webp",
        "width": 1600, "height": 1067, "alt": "…"
      },
      "seo": {
        "title": "…", "description": "…",
        "canonical": "https://…", "image": { "url": "…" }, "robots": "index,follow"
      }
    }
  ],
  "page": 1, "perPage": 20, "total": 1, "totalPages": 1
}
```

`category`, `author`, `cover` có thể là `null`. `url` là `null` khi website chưa điền tên miền. `seo.image` có cùng dạng với `cover`; ví dụ trên được rút gọn. Danh sách gồm cả bài `noindex`: hãy bỏ các bài có `seo.robots` là `noindex` khỏi sitemap.

**Ngôn ngữ.** Mỗi bản dịch là một bài riêng có `slug` riêng. Bài trả về có `locale` (`vi`, `en`, `ko`) và `translationOf` (id bài gốc, `null` nếu là bài gốc). Mặc định danh sách chỉ có ngôn ngữ chính của website; thêm `?locale=en` để lấy bản tiếng Anh.

### `GET /articles/{slug}`

Trả `{ "article": {…}, "css": "…" }`. `article` có mọi trường ở trên, thêm:

| Trường | |
|---|---|
| `contentHtml` | HTML đã làm sạch, nằm trong `<div class="dbs-article">`. **Không có tiêu đề bài** |
| `contentJson` | Nội dung dạng cây, cho ai muốn tự dựng giao diện |
| `toc` | Mục lục: `[{ "level": 2, "text": "…", "id": "…" }]`. `id` trùng với thẻ tiêu đề trong HTML |
| `assets` | Mọi ảnh dùng trong bài, cùng dạng với `cover` |
| `jsonLd` | Dữ liệu cấu trúc `Article`, chỉ gồm thông tin có thật trong bài |

**Bài đã đổi đường dẫn.** API trả HTTP **200** với `{ "movedTo": "slug-moi" }` và header `X-Moved-To`. Website của bạn cần tự chuyển hướng 301 sang trang có slug mới.

Cũng có thể gọi `GET /articles?slug=…`.

**Bộ nhớ đệm.** Phản hồi chi tiết có `ETag` và `Cache-Control: private, max-age=60`. Gửi lại đúng giá trị `ETag` trong `If-None-Match`; nếu bài và kiểu dáng chưa đổi, API trả `304` không có thân. Danh sách không có `ETag`.

### `GET /site`

Tên website, `baseUrl`, `articlePath`, `locale`, `categories`, `css` và cài đặt thương hiệu.

### `GET /redirects`

`{ "items": [{ "from": "slug-cu", "to": "slug-moi" }] }`: mọi địa chỉ cũ của các bài đang đăng.

## Hiện bài trên trang

```html
<head>
  <title>{{ article.seo.title }}</title>
  <meta name="description" content="{{ article.seo.description }}">
  <meta name="robots" content="{{ article.seo.robots }}">
  <link rel="canonical" href="{{ article.seo.canonical }}">        <!-- bỏ dòng này nếu null -->
  <meta property="og:title" content="{{ article.seo.title }}">
  <meta property="og:image" content="{{ article.seo.image.url }}"> <!-- bỏ dòng này nếu null -->
  <style>{{{ css }}}</style>
  <script type="application/ld+json">{{{ jsonLd }}}</script>
</head>
<body>
  <h1>{{ article.title }}</h1>
  {{{ article.contentHtml }}}
</body>
```

- `{{ … }}` là giá trị **phải escape HTML**. `{{{ … }}}` là giá trị in nguyên: `css` và `contentHtml` đã được máy chủ làm sạch.
- Khi in `jsonLd`, đổi ký tự `<` thành `\u003c` để nội dung không thể đóng thẻ `script`. Ví dụ: `JSON.stringify(article.jsonLd).replace(/</g, "\\u003c")`.
- Chỉ in tiêu đề một lần, làm `<h1>`.
- Mọi quy tắc CSS nằm dưới `.dbs-article` nên không ảnh hưởng phần còn lại của trang. Ngược lại, CSS chung của bạn (ví dụ `img { … }`) vẫn có thể tác động vào bài.
- Muốn `<h1>` theo kiểu của thương hiệu, đặt nó trong `<div class="dbs-article">`.
- Ảnh có `srcset`, kích thước và `loading="lazy"`. Ảnh tải trực tiếp từ máy chủ Blog Studio: nếu website có Content-Security-Policy, thêm máy chủ đó vào `img-src` và cho phép `<style>` của bài.

## Quản lý bài từ hệ thống khác (`/manage`)

| Địa chỉ | Quyền | |
|---|---|---|
| `GET /manage/articles` | `articles:write` | Mọi bài, kể cả nháp. Tham số: `status` (`draft`, `pending`, `published`, `archived`, `live`), `q`, `page`, `perPage`. Không có `status` thì bỏ qua bài lưu trữ |
| `POST /manage/articles` | `articles:write` | Tạo bản nháp, trả 201 |
| `GET /manage/articles/{id}` | `articles:write` | Bản đang soạn, kèm `version` |
| `PATCH /manage/articles/{id}` | `articles:write` | Sửa. **Bắt buộc `version`** |
| `POST /manage/articles/{id}/translations` | `articles:write` | Thêm bản dịch: `{ "locale": "en" }` (`vi`, `en`, `ko`). Trả về bản nháp chép từ bài gốc, hoặc bản đã có. Sửa và xuất bản như một bài riêng |
| `POST /manage/articles/{id}/submit` | `articles:write` | Gửi duyệt |
| `POST /manage/articles/{id}/publish` | `articles:publish` | Xuất bản. Thân: `{ "version": 3, "confirm": true }`, cả hai tùy chọn |
| `POST /manage/articles/{id}/unpublish` | `articles:publish` | Gỡ bài |
| `POST /manage/media` | `media:write` | Tải ảnh (`multipart/form-data`: `file`, `alt`), trả 201 |

Các trường có thể gửi khi tạo hoặc sửa, đều tùy chọn: `title`, `slug`, `excerpt`, `coverAssetId`, `contentJson`, `category`, `tags`, `author`, `seo` (`title`, `description`, `canonical`, `shareAssetId`, `noindex`). Trường không gửi thì giữ nguyên. Riêng `seo` được thay cả cụm: gửi đủ các giá trị muốn giữ.

```bash
# 1. tải ảnh → lấy id
curl -H "Authorization: Bearer $KEY" -F "file=@bien.jpg" -F "alt=Bãi biển buổi sáng" "$API/manage/media"

# 2. tạo bài, ảnh nằm giữa hai đoạn
curl -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" "$API/manage/articles" -d '{
  "title": "Bài từ hệ thống khác",
  "contentJson": { "type": "doc", "content": [
    { "type": "paragraph", "content": [{ "type": "text", "text": "Đoạn đầu." }] },
    { "type": "figure", "attrs": { "assetId": "<id ảnh>", "alt": "Bãi biển", "caption": "Buổi sáng", "width": 100, "align": "center" } },
    { "type": "paragraph", "content": [{ "type": "text", "text": "Đoạn sau." }] }
  ] }
}'
```

**Tránh ghi đè.** Mỗi lần thay đổi, `version` tăng. Gửi `version` bạn vừa đọc; nếu người khác đã sửa, API trả `409 version_conflict` và không ghi gì. Hãy đọc lại bài rồi quyết định.

### Các khối trong `contentJson`

| `type` | Thuộc tính và nội dung |
|---|---|
| `paragraph` | `content`: các nút `text` hoặc `hardBreak` |
| `heading` | `level`: 2 hoặc 3 |
| `bulletList`, `orderedList` | gồm `listItem`, mỗi mục mở đầu bằng `paragraph`; danh sách số có `start` |
| `blockquote`, `callout` | chứa khối khác; `callout.tone`: `info`, `tip`, `warning` |
| `table` | `tableRow` → `tableHeader` / `tableCell` (`colspan`, `rowspan`) → khối |
| `horizontalRule` | |
| `figure` | `assetId`, `alt`, `caption`, `width` (25, 33, 50, 66, 75, 100), `align` (`left`, `center`, `right`), `ratio` (`auto`, `16:9`, `4:3`, `1:1`, `3:4`), `fit` (`cover`, `contain`), `focus` (`center`, `top`, `bottom`, `left`, `right`) |
| `gallery` | `columns` 2 hoặc 3, `ratio`, `fit`, `items`: danh sách `{ assetId, alt, caption }` |
| `cta` | `label`, `url`, `note`, `align` |

Nút `text` có `marks`: `bold`, `italic`, `underline`, `strike`, hoặc `{ "type": "link", "attrs": { "href": "…" } }`. Liên kết chỉ nhận `http(s)`, `mailto:`, `tel:`, đường dẫn bắt đầu bằng `/` và neo `#`. Khối, thuộc tính và liên kết không hợp lệ bị loại khi lưu. Ảnh trong nội dung không thuộc website trở thành ô trống. Không gửi được HTML thô.

## Webhook: biết ngay khi bài thay đổi

Webhook giúp website xóa bộ nhớ đệm ngay. Không có webhook, bài mới hiện khi bộ nhớ đệm của bạn hết hạn.

Ở **Kết nối website**, nhập địa chỉ `https://` nhận tin. Hệ thống tạo **mã ký** (`whsec_…`); đặt mã này ở máy chủ của bạn. Bấm **Gửi thử** để kiểm tra.

| Sự kiện | Khi nào | `data` |
|---|---|---|
| `article.published` | Bài lên website | `articleId`, `slug`, `previousSlug`, `contentVersion` |
| `article.updated` | Bài đang đăng được cập nhật | như trên |
| `article.unpublished` | Bài bị gỡ hoặc lưu trữ | `articleId`, `slug`, `contentVersion` |
| `webhook.test` | Bấm **Gửi thử** | rỗng |

```http
POST /webhooks/danava
Content-Type: application/json
X-Danava-Event: article.updated
X-Danava-Delivery: 5b0f…
X-Danava-Signature: t=1798250000,v1=9f2c…

{"id":"5b0f…","event":"article.updated","siteId":"…","createdAt":"…","data":{"articleId":"…","slug":"…","previousSlug":null,"contentVersion":8}}
```

Nơi nhận cần làm bốn việc:

1. **Kiểm tra chữ ký** trên thân yêu cầu **nguyên gốc**, trước khi đọc JSON. `v1` là HMAC-SHA256, dạng hex, của chuỗi `t` + `.` + thân yêu cầu, với khóa là toàn bộ mã `whsec_…`.
2. **Từ chối tin quá cũ**, ví dụ `t` lệch hơn 5 phút.
3. **Bỏ qua tin trùng** theo `id` trong thân yêu cầu. Khi gửi lại, `id` không đổi. `X-Danava-Delivery` có cùng giá trị nhưng không nằm trong phần được ký.
4. Xóa bộ nhớ đệm của `slug`, `previousSlug` và danh sách, rồi trả mã 2xx trong vòng 8 giây.

Hãy coi webhook là tín hiệu để **đọc lại** từ API, đừng dùng `data` làm nội dung: các tin có thể tới không đúng thứ tự.

Nếu không nhận được 2xx, hệ thống thử tổng cộng 3 lần trong vài giây. Sau đó tin được ghi là **chưa gửi được** và có nút **Gửi lại**. Webhook không đi theo chuyển hướng và không gửi tới địa chỉ mạng nội bộ. Đổi thương hiệu, danh mục hay tên miền không tạo webhook.

### Kiểm tra chữ ký: Node.js

```js
import { createHmac, timingSafeEqual } from "node:crypto";

/** rawBody: Buffer hoặc chuỗi đúng như nhận được, chưa qua JSON.parse */
export function verifyDanava(rawBody, header, secret, maxAgeSeconds = 300) {
  const m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(header ?? "");
  if (!m || Math.abs(Date.now() / 1000 - Number(m[1])) > maxAgeSeconds) return false;
  const expected = createHmac("sha256", secret).update(`${m[1]}.`).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(m[2], "hex"));
}
```

### Kiểm tra chữ ký: PHP

```php
function verify_danava(string $rawBody, string $header, string $secret, int $maxAge = 300): bool {
    if (!preg_match('/^t=(\d+),v1=([0-9a-f]{64})$/D', $header, $m)) return false;
    if (abs(time() - (int) $m[1]) > $maxAge) return false;
    return hash_equals(hash_hmac('sha256', $m[1] . '.' . $rawBody, $secret), $m[2]);
}

$ok = verify_danava(file_get_contents('php://input'), $_SERVER['HTTP_X_DANAVA_SIGNATURE'] ?? '', getenv('DANAVA_WEBHOOK_SECRET') ?: '');
if (!$ok) { http_response_code(401); exit; }
```

## Chạy mã mẫu

Hai website mẫu có cùng chức năng: danh sách, trang chi tiết, thẻ SEO, chuyển hướng 301, sitemap, bộ nhớ đệm và nơi nhận webhook tại `/webhooks/danava`. Cả hai dùng đường dẫn `/bai-viet/{slug}`; hãy đặt **Đường dẫn bài viết** của website trong Blog Studio giống như vậy.

```bash
export DANAVA_API_URL=http://localhost:3000
export DANAVA_API_KEY=dbs_...
export DANAVA_WEBHOOK_SECRET=whsec_...      # bỏ trống: webhook bị từ chối

node examples/node-site/server.mjs                                  # Node 20+, http://localhost:4100
php -S localhost:4200 examples/php/index.php                        # PHP 8.0+ với curl, mbstring
```

Trong PowerShell, thay `export TÊN=giá_trị` bằng `$env:TÊN = "giá_trị"`. Khi thử trên máy, máy chủ Blog Studio cần `SITE_URL=http://localhost:3000` để ảnh trỏ đúng, và `BLOG_WEBHOOK_ALLOW_LOCAL=true` để gửi được webhook tới `localhost`.

Bộ nhớ đệm mặc định là 300 giây, đổi bằng `DANAVA_CACHE_SECONDS`. Bản PHP lưu đệm ra tệp: đặt `DANAVA_CACHE_DIR` là thư mục ghi được, nằm ngoài thư mục web. Cách cấu hình Apache/cPanel nằm ở đầu tệp PHP.

## Dùng HTML xuất ra

Trong trình soạn thảo, mở **⋯** rồi chọn:

- **Tải HTML (ảnh dùng đường dẫn)**: tệp nhỏ, ảnh tải từ máy chủ Blog Studio. Ảnh chỉ hiện với khách khi bài **đang được xuất bản** trong Blog Studio.
- **Tải HTML (ảnh nằm trong tệp)**: tệp lớn hơn, ảnh nhúng sẵn, không phụ thuộc máy chủ.

Tệp gồm một thẻ `<style>` và một thẻ `<article>` có sẵn `<h1>`. Dán cả hai vào chỗ cần hiện. Nếu trang đã có tiêu đề riêng, xóa khối `<h1>` trong tệp. HTML được xuất từ **bản đang soạn**, kể cả phần chưa đăng. Tệp không có thẻ SEO; phần này bạn tự thêm ở trang của mình.

Một số hệ quản trị nội dung lọc bỏ thẻ `<style>`: khi đó đưa phần CSS vào tệp CSS của website.

## Danh sách kiểm tra trước khi chạy thật

- [ ] Khóa chỉ nằm ở máy chủ và chỉ có quyền cần dùng.
- [ ] Trang chi tiết hiện đúng thứ tự ảnh, chú thích, bảng và nút.
- [ ] Địa chỉ không tồn tại trả 404; địa chỉ cũ chuyển hướng 301.
- [ ] Có `<title>`, mô tả, canonical và JSON-LD; sitemap không chứa bài `noindex`.
- [ ] Gỡ bài thì trang biến mất sau khi webhook tới hoặc hết bộ nhớ đệm.
- [ ] Tắt thử kết nối tới API: website vẫn hiện bản đã lưu đệm.
- [ ] Nơi nhận webhook từ chối chữ ký sai.
