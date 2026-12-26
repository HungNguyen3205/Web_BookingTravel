/**
 * Website mẫu (Node 20+, không cần cài thư viện) lấy bài từ DANAVA Blog Studio.
 *
 *   DANAVA_API_KEY=dbs_… DANAVA_WEBHOOK_SECRET=… DANAVA_API_URL=https://studio.example.com node server.mjs
 *
 * Biến môi trường
 *   DANAVA_API_KEY         khóa có quyền content:read. Chỉ nằm trên máy chủ này, không bao giờ gửi xuống trình duyệt.
 *   DANAVA_API_URL         địa chỉ Blog Studio (mặc định http://localhost:3000)
 *   DANAVA_WEBHOOK_SECRET  chuỗi bí mật ở trang “Kết nối website”; bỏ trống thì webhook bị từ chối
 *   PORT                   mặc định 4100
 *   DANAVA_CACHE_SECONDS   mặc định 300
 *
 * Địa chỉ: /  ·  /bai-viet/{slug}  ·  /sitemap.xml  ·  POST /webhooks/danava
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";

const API = (process.env.DANAVA_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
const KEY = process.env.DANAVA_API_KEY ?? "";
const SECRET = process.env.DANAVA_WEBHOOK_SECRET ?? "";
const PORT = Number(process.env.PORT ?? 4100);
const TTL = Number(process.env.DANAVA_CACHE_SECONDS ?? 300) * 1000;
if (!KEY) {
  console.error("Thiếu DANAVA_API_KEY");
  process.exit(1);
}

/* ---------- API + bộ nhớ đệm ---------- */
const cache = new Map(); // path -> { data, etag, until }
let generation = 0; // tăng khi có webhook, để câu trả lời đang tải dở không ghi lại nội dung cũ

class ApiError extends Error {}

/** Trả dữ liệu, hoặc null khi không có (404). Blog Studio tạm lỗi thì dùng bản đã lưu. */
async function api(path) {
  const old = cache.get(path);
  if (old && old.until > Date.now()) return old.data;
  const started = generation;
  let res;
  try {
    res = await fetch(`${API}/api/v1/${path}`, {
      headers: { authorization: `Bearer ${KEY}`, ...(old?.etag ? { "if-none-match": old.etag } : {}) },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) return cache.delete(path), null;
    if (res.status === 304) return (old.until = Date.now() + TTL), old.data;
    if (!res.ok) throw new ApiError(`Blog Studio trả về ${res.status}`);
    const data = await res.json();
    if (generation === started) {
      if (cache.size >= 500) cache.delete(cache.keys().next().value);
      cache.set(path, { data, etag: res.headers.get("etag"), until: Date.now() + TTL });
    }
    return data;
  } catch (e) {
    // khóa sai hoặc bị thu hồi thì không dùng tiếp bản cũ
    if (old && res?.status !== 401 && res?.status !== 403) return old.data;
    throw e;
  }
}

/* ---------- Giao diện ---------- */
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const link = (slug) => `/bai-viet/${encodeURIComponent(slug)}`;
const date = (iso) => new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

function layout({ site, title, head = "", main }) {
  return `<!doctype html>
<html lang="${esc(site.locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${head}
<style>
body{margin:0;font-family:Roboto,"Segoe UI",system-ui,sans-serif;color:#24324a;background:#fff}
.wrap{max-width:820px;margin:0 auto;padding:24px 20px 64px}
.top{border-bottom:1px solid #e3e8ef}.top a{display:block;max-width:820px;margin:0 auto;padding:16px 20px;font-weight:700;color:#0b1e3a;text-decoration:none}
.card{display:grid;grid-template-columns:200px 1fr;gap:20px;padding:20px 0;border-bottom:1px solid #e3e8ef}
.card img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:10px}.card h2{margin:0 0 6px;font-size:1.2rem}.card a{color:#0b1e3a}
.meta{color:#5f6c80;font-size:.9rem}.cover{display:block;width:100%;height:auto;border-radius:12px;margin:0 0 28px}
@media(max-width:560px){.card{grid-template-columns:1fr}}
</style>
</head>
<body>
<header class="top"><a href="/">${esc(site.name)}</a></header>
<main class="wrap">
${main}
</main>
</body>
</html>`;
}

function listPage(site, list) {
  const cards = list.items.map(
    (a) => `<article class="card">${a.cover ? `<img src="${esc(a.cover.smallUrl ?? a.cover.url)}" alt="${esc(a.cover.alt)}" width="${a.cover.width}" height="${a.cover.height}" loading="lazy">` : "<span></span>"}<div><h2><a href="${link(a.slug)}">${esc(a.title)}</a></h2><p class="meta">${date(a.publishedAt)}</p><p>${esc(a.excerpt)}</p></div></article>`,
  );
  const nav = [list.page > 1 && `<a rel="prev" href="/?page=${list.page - 1}">← Bài mới hơn</a>`, list.page < list.totalPages && `<a rel="next" href="/?page=${list.page + 1}">Bài cũ hơn →</a>`].filter(Boolean).join(" · ");
  const canonical = site.baseUrl ? `<link rel="canonical" href="${esc(site.baseUrl)}/${list.page > 1 ? `?page=${list.page}` : ""}">` : "";
  return layout({ site, title: site.name, head: canonical, main: `<h1>Bài viết</h1>\n${cards.join("\n") || "<p>Chưa có bài viết.</p>"}\n<p>${nav}</p>` });
}

function articlePage(site, { article: a, css }) {
  const { seo } = a;
  const head = [
    `<meta name="description" content="${esc(seo.description)}">`,
    `<meta name="robots" content="${esc(seo.robots)}">`,
    seo.canonical && `<link rel="canonical" href="${esc(seo.canonical)}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:title" content="${esc(seo.title)}">`,
    `<meta property="og:description" content="${esc(seo.description)}">`,
    a.url && `<meta property="og:url" content="${esc(a.url)}">`,
    seo.image && `<meta property="og:image" content="${esc(seo.image.url)}">`,
    // “<” được mã hóa để chữ trong bài không thể đóng thẻ script
    `<script type="application/ld+json">${JSON.stringify(a.jsonLd).replace(/</g, "\\u003c")}</script>`,
    `<style>${css}</style>`,
  ].filter(Boolean);
  const cover = a.cover ? `<img class="cover" src="${esc(a.cover.url)}" alt="${esc(a.cover.alt)}" width="${a.cover.width}" height="${a.cover.height}">` : "";
  // contentHtml đã được Blog Studio lọc: in nguyên, không escape, không tự sắp xếp lại ảnh
  return layout({ site, title: seo.title, head: head.join("\n"), main: `<div class="dbs-article"><h1>${esc(a.title)}</h1></div>\n<p class="meta">${[a.category, a.author, date(a.publishedAt)].filter(Boolean).map(esc).join(" · ")}</p>\n${cover}\n${a.contentHtml}` });
}

async function sitemap(site) {
  const urls = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const list = await api(`articles?perPage=100&page=${page}`);
    pages = list.totalPages;
    // bỏ bài noindex và bài có canonical ở nơi khác
    for (const a of list.items) if (a.url && a.seo.robots !== "noindex" && a.seo.canonical === a.url) urls.push(`<url><loc>${esc(a.url)}</loc><lastmod>${a.updatedAt}</lastmod></url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${site.baseUrl ? `<url><loc>${esc(site.baseUrl)}/</loc></url>\n` : ""}${urls.join("\n")}\n</urlset>\n`;
}

/* ---------- Webhook ---------- */
const done = new Map(); // mã sự kiện -> lúc xử lý

function signatureOk(header, raw) {
  const m = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/.exec(header ?? "");
  if (!SECRET || !m || Math.abs(Date.now() / 1000 - Number(m[1])) > 300) return false; // quá 5 phút: có thể là gửi lại từ kẻ khác
  return timingSafeEqual(createHmac("sha256", SECRET).update(`${m[1]}.`).update(raw).digest(), Buffer.from(m[2], "hex"));
}

async function webhook(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    if ((size += c.length) > 64 * 1024) return [413, "too large"];
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks); // ký trên đúng các byte nhận được, trước khi đọc JSON
  if (!signatureOk(req.headers["x-danava-signature"], raw)) return [401, "bad signature"];
  let event;
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    return [400, "bad json"];
  }
  // dùng id trong phần đã ký, không dùng header vì header không được ký
  if (typeof event?.id !== "string") return [400, "bad event"];
  if (done.has(event.id)) return [200, "duplicate"];
  generation++;
  cache.clear();
  done.set(event.id, Date.now());
  for (const [id, at] of done) if (Date.now() - at > 86_400_000) done.delete(id);
  return [200, "ok"];
}

/* ---------- Máy chủ ---------- */
async function handle(req, res) {
  const url = new URL(req.url, "http://site.local");
  const send = (status, type, text, headers = {}) => res.writeHead(status, { "content-type": `${type}; charset=utf-8`, "x-content-type-options": "nosniff", ...headers }).end(req.method === "HEAD" ? undefined : text);
  if (url.pathname === "/webhooks/danava") {
    if (req.method !== "POST") return send(405, "text/plain", "POST only", { allow: "POST" });
    const [status, text] = await webhook(req);
    return send(status, "text/plain", text);
  }
  if (req.method !== "GET" && req.method !== "HEAD") return send(405, "text/plain", "GET only", { allow: "GET, HEAD" });
  const site = await api("site");
  const missing = () => send(404, "text/html", layout({ site, title: "Không tìm thấy", head: '<meta name="robots" content="noindex">', main: '<h1>Không tìm thấy trang</h1><p><a href="/">Về trang bài viết</a></p>' }));

  if (url.pathname === "/") {
    const page = Number(url.searchParams.get("page") ?? 1);
    if (!Number.isInteger(page) || page < 1 || page > 10_000) return missing();
    const list = await api(`articles?perPage=10&page=${page}`);
    return page > 1 && !list.items.length ? missing() : send(200, "text/html", listPage(site, list));
  }
  if (url.pathname === "/sitemap.xml") return send(200, "application/xml", await sitemap(site));
  const slug = /^\/bai-viet\/([a-z0-9-]{1,200})\/?$/.exec(url.pathname)?.[1];
  const found = slug ? await api(`articles/${slug}`) : null;
  if (!found) return missing();
  if (found.movedTo) return send(301, "text/plain", "Moved", { location: link(found.movedTo) });
  return send(200, "text/html", articlePage(site, found));
}

createServer((req, res) => {
  handle(req, res).catch((e) => {
    console.error(e.message);
    if (res.headersSent) return res.destroy();
    res.writeHead(503, { "content-type": "text/plain; charset=utf-8", "retry-after": "30" }).end("Trang đang bận, vui lòng thử lại sau ít phút.");
  });
}).listen(PORT, () => console.log(`Website mẫu: http://localhost:${PORT}`));
