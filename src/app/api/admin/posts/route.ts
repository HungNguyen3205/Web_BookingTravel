import { desc, eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { AuthError, audit, requireAction } from "@/lib/auth/dal";
import { slugify } from "@/lib/media-url";
import { cleanFbUrl, cleanPhotos, POSTS_TAG } from "@/lib/posts";

/**
 * Admin → Blog: download every post as one JSON file (backup / template), or load a JSON file of posts.
 * A route handler (not a Server Action) because 50 posts in three languages are well over the 1 MB action limit.
 *
 * File shape — a list, or { "posts": [...] }:
 *   { "slug": "best-time-to-visit-da-nang",      optional: made from the English title
 *     "title": "…", "titleVi": "…", "titleKo": "…",          Korean is optional everywhere
 *     "excerpt": "…", "excerptVi": "…", "excerptKo": "…",    optional
 *     "body": "…", "bodyVi": "…", "bodyKo": "…",             text with the marks of lib/post-body
 *     "cover": "places/hoi-an.jpg",                optional: file under /public/images or "/media/…"
 *     "photos": ["/media/…webp", "…"],             optional: the album under the text
 *     "fbUrl": "https://www.facebook.com/…",       optional: a public Facebook post shown under the text
 *     "published": true, "publishedAt": "2026-12-01" }       optional
 */
const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) =>
  text(max)
    .nullish()
    .transform((v) => v || null);
const post = z.object({
  slug: optional(80),
  title: text(160).min(1, "thiếu title (tiêu đề tiếng Anh)"),
  titleVi: text(160).min(1, "thiếu titleVi (tiêu đề tiếng Việt)"),
  titleKo: optional(160),
  excerpt: optional(300),
  excerptVi: optional(300),
  excerptKo: optional(300),
  body: text(40_000).min(1, "thiếu body (nội dung tiếng Anh)"),
  bodyVi: text(40_000).min(1, "thiếu bodyVi (nội dung tiếng Việt)"),
  bodyKo: optional(40_000),
  cover: optional(200),
  photos: z.array(z.string()).nullish(),
  fbUrl: optional(600),
  published: z.boolean().optional(),
  publishedAt: z.coerce.date().nullish(),
});
const MAX_POSTS = 300;
const MAX_BYTES = 12 * 1024 * 1024;

async function user() {
  try {
    return { user: await requireAction("content") };
  } catch (e) {
    if (e instanceof AuthError) return { error: Response.json({ error: e.message }, { status: 401 }) };
    throw e;
  }
}

export async function GET() {
  const auth = await user();
  if (!auth.user) return auth.error;
  const p = schema.posts;
  const rows = await db.select().from(p).orderBy(desc(p.publishedAt), desc(p.createdAt));
  const posts = rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    titleVi: r.titleVi,
    titleKo: r.titleKo,
    excerpt: r.excerpt,
    excerptVi: r.excerptVi,
    excerptKo: r.excerptKo,
    body: r.body,
    bodyVi: r.bodyVi,
    bodyKo: r.bodyKo,
    cover: r.cover,
    photos: r.photos,
    fbUrl: r.fbUrl,
    published: r.published,
    publishedAt: r.publishedAt,
  }));
  return new Response(JSON.stringify({ posts }, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="blog-posts.json"`, "cache-control": "no-store" },
  });
}

export async function POST(request: Request) {
  const auth = await user();
  if (!auth.user) return auth.error;
  const form = await request.formData();
  const file = form.get("file");
  const publish = form.get("publish") === "on";
  const overwrite = form.get("overwrite") === "on";
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Chọn một file .json." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "File quá lớn (tối đa 12 MB)." }, { status: 400 });

  let raw: unknown;
  try {
    raw = JSON.parse((await file.text()).replace(/^﻿/, ""));
  } catch {
    return Response.json({ error: "File không phải JSON hợp lệ (kiểm tra dấu phẩy, dấu ngoặc kép)." }, { status: 400 });
  }
  const list = Array.isArray(raw) ? raw : (raw as { posts?: unknown } | null)?.posts;
  if (!Array.isArray(list) || list.length === 0) return Response.json({ error: "File cần là một danh sách bài viết, hoặc { \"posts\": [ … ] }." }, { status: 400 });
  if (list.length > MAX_POSTS) return Response.json({ error: `Tối đa ${MAX_POSTS} bài mỗi lần nhập.` }, { status: 400 });

  // check everything first: one bad post stops the import before anything is written
  const problems: string[] = [];
  const checked = list.flatMap((item, i) => {
    const parsed = post.safeParse(item);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      // zod's own wording for a missing or non-text field is English: say it in Vietnamese
      const why = issue.message.startsWith("Invalid input") ? "thiếu, hoặc không phải dạng chữ" : issue.message.startsWith("Too big") ? "quá dài" : issue.message;
      problems.push(`Bài ${i + 1}: ${issue.path.join(".") || "?"} — ${why}`);
      return [];
    }
    return [{ ...parsed.data, slug: slugify(parsed.data.slug || parsed.data.title), photos: cleanPhotos(parsed.data.photos) }];
  });
  const posts = await Promise.all(checked.map(async (p) => ({ ...p, fbUrl: await cleanFbUrl(p.fbUrl) })));
  const seen = new Set<string>();
  for (const [i, p] of posts.entries()) {
    if (seen.has(p.slug)) problems.push(`Bài ${i + 1}: slug “${p.slug}” bị trùng trong file`);
    seen.add(p.slug);
  }
  if (problems.length) return Response.json({ error: `File có ${problems.length} lỗi, chưa nhập bài nào.`, problems: problems.slice(0, 20) }, { status: 400 });

  const t = schema.posts;
  const existing = new Map((await db.select({ id: t.id, slug: t.slug, publishedAt: t.publishedAt }).from(t)).map((r) => [r.slug, r]));
  let added = 0;
  let updated = 0;
  let skipped = 0;
  const now = Date.now();
  await db.transaction(async (tx) => {
    for (const [i, p] of posts.entries()) {
      const published = p.published ?? publish;
      const before = existing.get(p.slug);
      const { publishedAt, ...fields } = p;
      if (before) {
        if (!overwrite) {
          skipped++;
          continue;
        }
        await tx
          .update(t)
          .set({ ...fields, published, publishedAt: publishedAt ?? before.publishedAt ?? (published ? new Date() : null) })
          .where(eq(t.id, before.id));
        updated++;
      } else {
        // no date in the file: keep the file's order on /blog (first post = newest)
        await tx.insert(t).values({ ...fields, published, publishedAt: publishedAt ?? (published ? new Date(now - i * 60_000) : null) });
        added++;
      }
    }
  });
  revalidateTag(POSTS_TAG, { expire: 0 });
  await audit(auth.user.id, "import", "post", null, { added, updated, skipped, file: file.name });
  return Response.json({ ok: true, added, updated, skipped });
}
