/**
 * Puts the articles in content/blog/*.md on a running website, through its own API (so the database is never opened twice).
 *
 *   npm run blog:articles -- --url http://localhost:3000            check the files, change nothing
 *   BLOG_API_KEY=dbs_… npm run blog:articles -- --url https://… --publish
 *
 * The key needs: articles:write, media:write, articles:publish (Blog Studio → Kết nối website). Articles that already exist
 * at the same address are left alone, so edits made in the admin are never overwritten; add --update to replace them.
 *
 * Languages: content/blog/en and content/blog/ko hold the English and Korean versions, matched by the number in the file name.
 * They only carry text: the photos are taken, in order, from the Vietnamese file (![caption|alt]), and links are written as
 * (blog:02) and (tour:bana), which become the address in that language.
 *
 * Photos come from the website's own library (/media/<id>/…); uploading the same photo again reuses the stored copy.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { figure, walk, type DocNode } from "../src/lib/blog/doc";
import { markdownToBlocks } from "../src/lib/blog/markdown";

const arg = (name: string) => process.argv[process.argv.indexOf(`--${name}`) + 1];
const has = (name: string) => process.argv.includes(`--${name}`);
const url = (has("url") ? arg("url") : "http://localhost:3000").replace(/\/$/, "");
const key = process.env.BLOG_API_KEY ?? "";
const dir = join(process.cwd(), "content/blog");

type Photo = { id: string; alt: string };
type Locale = "vi" | "en" | "ko";
type Source = { file: string; locale: Locale; no: string; meta: Record<string, string>; cover: Photo; photos: Photo[]; build: (asset: (id: string) => string) => DocNode };

const files = (locale: Locale) => {
  const folder = locale === "vi" ? dir : join(dir, locale);
  return existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith(".md")).sort().map((f) => (locale === "vi" ? f : `${locale}/${f}`)) : [];
};
const number = (file: string) => file.split("/").pop()!.slice(0, 2);
const text = (file: string) => readFileSync(join(dir, file), "utf8").replace(/\r/g, "");
const categories: Record<string, Record<Locale, string>> = {
  "Kinh nghiệm du lịch": { vi: "Kinh nghiệm du lịch", en: "Travel tips", ko: "여행 팁" },
  "Điểm đến": { vi: "Điểm đến", en: "Destinations", ko: "여행지" },
};

/** A translation written out in full: photos and category from the original, addresses in its own language. */
function complete(file: string, locale: Locale, original: Source) {
  const ids = original.photos.map((p) => p.id);
  let used = 0;
  const full = text(file)
    .replace(/^cover: /m, () => `category: ${categories[original.meta.category][locale]}\ncover: ${original.cover.id} | `)
    .replace(/^!\[([^|\]]+)\|([^\]]+)\]$/gm, (_, caption: string, alt: string) => `![${caption}](${ids[used++]} "${alt}")`)
    .replace(/\]\(tour:([\w-]+)\)/g, `](/${locale}/tours/$1)`)
    .replace(/\]\(blog:(\d\d)\)/g, (_, no: string) => {
      const target = files(locale).find((f) => number(f) === no);
      if (!target) throw new Error(`${file}: liên kết tới bài ${no} không có bản ${locale}`);
      return `](/${locale}/blog/${/^slug: (\S+)$/m.exec(text(target))![1]})`;
    });
  if (used !== ids.length) throw new Error(`${file}: có ${used} ảnh, bản tiếng Việt có ${ids.length}`);
  return full;
}

function read(file: string, locale: Locale = "vi", original?: Source): Source {
  const [, head, bodyText] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(original ? complete(file, locale, original) : text(file)) ?? [];
  if (!bodyText) throw new Error(`${file}: thiếu phần thông tin đầu bài (---)`);
  const meta = Object.fromEntries(head.split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim().replace(/^"(.*)"$/, "$1")]));
  const [coverId, coverAlt] = meta.cover.split("|").map((v) => v.trim());
  const photos: Photo[] = [];
  const parts: ((asset: (id: string) => string) => DocNode)[] = [];
  const keep = (make: (typeof parts)[number]) => `[[KEEP:${parts.push(make)}]]`;
  const source = bodyText
    .replace(/^!\[([^\]]+)\]\((\w+) "([^"]+)"\)$/gm, (_, caption: string, id: string, alt: string) => {
      photos.push({ id, alt });
      return keep((asset) => figure({ assetId: asset(id), caption, alt }));
    })
    .replace(/^\[\[CTA: ([^|]+) \| (\S+) \| ([^\]]+)\]\]$/gm, (_, label: string, link: string, note: string) => keep(() => ({ type: "cta", attrs: { label, url: link, note, align: "center" } })));
  return { file, locale, no: number(file), meta, cover: { id: coverId, alt: coverAlt }, photos, build: (asset) => ({ type: "doc", content: markdownToBlocks(source, { kept: parts.map((p) => p(asset)) }) }) };
}

const originals = files("vi").map((f) => read(f));
const sources = [
  ...originals,
  ...(["en", "ko"] as const).flatMap((locale) =>
    files(locale).map((f) => {
      const original = originals.find((o) => o.no === number(f));
      if (!original) throw new Error(`${f}: không có bài tiếng Việt cùng số`);
      return read(f, locale, original);
    }),
  ),
];
/** Google cuts by width: a Korean letter takes about two Latin ones. */
const width = (v = "") => [...v].reduce((n, c) => n + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af]/.test(c) ? 2 : 1), 0);

/** What search engines and readers need from every article. */
function check(s: Source) {
  const out: string[] = [];
  const { meta } = s;
  const rule = (ok: boolean, text: string) => void (ok || out.push(text));
  rule(!!meta.title && meta.title.length <= 110, "tiêu đề trống hoặc dài hơn 110 ký tự");
  rule(!!meta.seoTitle && width(meta.seoTitle) <= 60, `tiêu đề Google ${width(meta.seoTitle)} ký tự (tối đa 60)`);
  const wide = width(meta.description);
  rule(wide >= 110 && wide <= 160, `mô tả Google ${wide} ký tự (110–160, chữ Hàn tính là 2)`);
  rule(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(meta.slug ?? ""), "địa chỉ (slug) chưa hợp lệ");
  rule(!!meta.excerpt && !!meta.category && !!meta.tags, "thiếu tóm tắt, danh mục hoặc thẻ");
  const doc = s.build((id) => id);
  let headings = 0;
  const links: string[] = [];
  const words: string[] = [];
  const at = `/${s.locale}/`;
  walk(doc, (n) => {
    if (n.type === "heading" && n.attrs?.level === 2) headings++;
    if (n.text) words.push(n.text);
    for (const m of n.marks ?? []) if (m.type === "link") links.push(String(m.attrs?.href));
    if (n.type === "cta") links.push(String(n.attrs?.url));
  });
  rule(headings >= 4, "cần ít nhất 4 mục H2");
  rule(s.photos.length >= 2, "cần ít nhất 2 ảnh trong bài");
  rule(!/!\[|\[\[|\]\(/.test(words.join(" ")), "còn ký hiệu Markdown chưa đổi được");
  rule(links.some((l) => l.startsWith(`${at}tours/`)) && links.some((l) => l.startsWith(`${at}blog/`)), "thiếu liên kết tới tour hoặc bài khác");
  for (const l of links) {
    if (l.startsWith("/")) rule(l.startsWith(at), `liên kết sang ngôn ngữ khác: ${l}`);
    if (l.startsWith(`${at}blog/`)) rule(sources.some((o) => `/${o.locale}/blog/${o.meta.slug}` === l), `liên kết tới bài không có: ${l}`);
  }
  return { problems: out, words: words.join(" ").split(/\s+/).length, links };
}

let bad = 0;
const inside = new Set<string>();
for (const s of sources) {
  const { problems, words, links } = check(s);
  links.filter((l) => l.startsWith("/")).forEach((l) => inside.add(l));
  bad += problems.length;
  console.log(`${problems.length ? "✗" : "✓"} ${s.file} · ${words} chữ · ${s.photos.length} ảnh${problems.map((p) => `\n    - ${p}`).join("")}`);
}
if (new Set(sources.map((s) => s.meta.slug)).size !== sources.length) throw new Error("Có hai bài trùng địa chỉ.");
if (bad) process.exit(1);
for (const l of inside) {
  if (/^\/\w\w\/blog\//.test(l)) continue;
  const r = await fetch(url + l, { redirect: "manual" });
  await r.body?.cancel();
  if (r.status !== 200) throw new Error(`Liên kết hỏng trên website: ${l} (${r.status})`);
}
console.log(`✓ ${inside.size} liên kết trong bài đều mở được.`);
if (!has("publish")) {
  console.log("Chỉ kiểm tra, chưa đăng bài. Thêm --publish để đăng.");
  process.exit(0);
}
if (!key) throw new Error("Thiếu khóa API: đặt biến BLOG_API_KEY.");

type Reply = { id: string; version: number; slug: string; items: { id: string; slug: string; locale: Locale; translationOf: string | null }[]; article?: Reply };
async function api(method: string, path: string, body?: unknown): Promise<Reply> {
  const form = body instanceof FormData;
  const r = await fetch(`${url}/api/v1/manage/${path}`, {
    method,
    headers: { authorization: `Bearer ${key}`, ...(body && !form ? { "content-type": "application/json" } : {}) },
    body: form ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${JSON.stringify(data)}`);
  return data;
}
const stored = new Map<string, string>();
async function photo({ id, alt }: Photo) {
  if (stored.has(id)) return;
  const r = await fetch(`${url}/media/${id}/anh.webp`);
  if (!r.ok) throw new Error(`Không tải được ảnh ${id} từ website (${r.status}).`);
  const form = new FormData();
  form.set("file", new File([await r.arrayBuffer()], `${id}.webp`, { type: "image/webp" }));
  form.set("alt", alt);
  stored.set(id, (await api("POST", "media", form)).id);
}

const existing = new Map<string, string>();
const translated = new Map<string, string>(); // "original id + language" → its translation, whatever its address is now
for (let page = 1; ; page++) {
  const { items } = await api("GET", `articles?perPage=50&page=${page}`);
  for (const a of items) {
    existing.set(a.slug, a.id);
    if (a.translationOf) translated.set(`${a.translationOf} ${a.locale}`, a.id);
  }
  if (items.length < 50) break;
}
// the last file goes first, so number 01 ends up newest and leads the list
for (const s of (["vi", "en", "ko"] as const).flatMap((l) => sources.filter((x) => x.locale === l).reverse())) {
  const { meta } = s;
  const original = s.locale === "vi" ? undefined : existing.get(originals.find((o) => o.no === s.no)!.meta.slug);
  if (s.locale !== "vi" && !original) {
    console.log(`– ${meta.slug}: bỏ qua, chưa có bài tiếng Việt trên website`);
    continue;
  }
  const old = original ? translated.get(`${original} ${s.locale}`) : existing.get(meta.slug);
  if (old && !has("update")) {
    console.log(`– ${meta.slug}: đã có, giữ nguyên`);
    continue;
  }
  for (const p of [s.cover, ...s.photos]) await photo(p);
  const fields = {
    title: meta.title,
    slug: meta.slug,
    excerpt: meta.excerpt,
    category: meta.category,
    tags: meta.tags.split(",").map((t) => t.trim()),
    coverAssetId: stored.get(s.cover.id),
    contentJson: s.build((id) => stored.get(id)!),
    seo: { title: meta.seoTitle, description: meta.description },
  };
  const view = (r: Reply) => r.article ?? r;
  // a translation starts as a copy of the original, then gets its own text
  const target = old ? view(await api("GET", `articles/${old}`)) : original ? view(await api("POST", `articles/${original}/translations`, { locale: s.locale })) : null;
  const saved = view(target ? await api("PATCH", `articles/${target.id}`, { version: target.version, ...fields }) : await api("POST", "articles", fields));
  existing.set(meta.slug, saved.id);
  await api("POST", `articles/${saved.id}/publish`, { version: saved.version });
  console.log(`✓ ${meta.slug}: đã ${old ? "cập nhật" : "đăng"}`);
}
