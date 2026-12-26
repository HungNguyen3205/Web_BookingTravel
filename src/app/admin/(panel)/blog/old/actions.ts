"use server";

import { and, eq, ne } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, optText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";
import { slugify } from "@/lib/media-url";
import { cleanFbUrl, cleanPhotos, POSTS_TAG } from "@/lib/posts";

const input = z.object({
  slug: z.string().trim().max(80),
  // titles may stay empty for an album / Facebook post: savePost names it by the date
  title: z.string().trim().max(160, "Tối đa 160 ký tự"),
  titleVi: z.string().trim().max(160, "Tối đa 160 ký tự"),
  titleKo: optText(160),
  excerpt: optText(300),
  excerptVi: optText(300),
  excerptKo: optText(300),
  // the text may stay empty when the post is an album or a Facebook post — checked in savePost
  body: z.string().trim().max(40_000, "Tối đa 40000 ký tự"),
  bodyVi: z.string().trim().max(40_000, "Tối đa 40000 ký tự"),
  bodyKo: optText(40_000),
  cover: optText(200),
  photos: z.string().max(20_000).optional(),
  fbUrl: z.string().trim().max(600).optional(),
  published: checkbox,
});

export async function savePost(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const parsed = input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Có ô nhập quá dài — xem các ô báo đỏ." };
  let photos: string[] = [];
  try {
    photos = cleanPhotos(JSON.parse(parsed.data.photos || "[]"));
  } catch {
    // not a list: no album
  }
  const fbUrl = await cleanFbUrl(parsed.data.fbUrl);
  if (parsed.data.fbUrl && !fbUrl) return { errors: { fbUrl: "Đây không phải link bài viết Facebook (https://www.facebook.com/…)" }, message: "Link Facebook chưa đúng." };
  let { title, titleVi } = parsed.data;
  if (!photos.length && !fbUrl) {
    // Keep the unfilled language empty so the public site can translate from the one the editor wrote.
    const hasVi = titleVi && parsed.data.bodyVi;
    const hasEn = title && parsed.data.body;
    if (!hasVi && !hasEn) {
      const errors = {
        ...(titleVi ? {} : { titleVi: "Nhập tiêu đề" }),
        ...(parsed.data.bodyVi ? {} : { bodyVi: "Nhập nội dung" }),
      };
      return { errors, message: "Bài viết cần tiêu đề và nội dung (một thứ tiếng là đủ) — hoặc chỉ cần dán link bài Facebook / thêm album ảnh." };
    }
  } else {
    // a Facebook post or an album needs nothing else: one title serves both languages, none = named by today's date
    const day = (locale: string, month: "2-digit" | "short") => new Date().toLocaleDateString(locale, { timeZone: "Asia/Ho_Chi_Minh", day: "numeric", month, year: "numeric" });
    if (!title && !titleVi) {
      parsed.data.titleKo ||= `고객과 함께한 순간 – ${day("ko-KR", "short")}`;
      title = `Moments with our guests – ${day("en-GB", "short")}`;
      titleVi = `Khoảnh khắc cùng khách – ${day("vi-VN", "2-digit")}`;
    }
  }
  const id = String(form.get("id") ?? "");
  const p = schema.posts;
  const free = async (slug: string) => {
    const [taken] = await db
      .select({ id: p.id })
      .from(p)
      .where(id ? and(eq(p.slug, slug), ne(p.id, id)) : eq(p.slug, slug))
      .limit(1);
    return !taken;
  };
  // the address comes from what was typed, else from the English title (numbered when that one is taken)
  let slug = slugify(parsed.data.slug || title || titleVi);
  if (!(await free(slug))) {
    if (parsed.data.slug) return { errors: { slug: "Địa chỉ này đã dùng cho bài khác" }, message: "Địa chỉ bài viết bị trùng." };
    const base = slug.slice(0, 55);
    let n = 2;
    while (!(await free(`${base}-${n}`))) n++;
    slug = `${base}-${n}`;
  }

  const data = { ...parsed.data, title, titleVi, slug, photos, fbUrl };
  if (id) {
    const [before] = await db.select({ publishedAt: p.publishedAt, title: p.title, titleVi: p.titleVi, titleKo: p.titleKo, excerpt: p.excerpt, excerptVi: p.excerptVi, excerptKo: p.excerptKo, body: p.body, bodyVi: p.bodyVi, bodyKo: p.bodyKo }).from(p).where(eq(p.id, id));
    if (!before) return { message: "Bài viết không tồn tại." };
    // Older posts copied VI into EN/KO. Clear only those copies; distinct editor translations stay.
    if (before.title && before.title === before.titleVi && data.title === before.title) data.title = "";
    if (before.titleKo && before.titleKo === before.titleVi && data.titleKo === before.titleKo) data.titleKo = null;
    if (before.excerpt && before.excerpt === before.excerptVi && data.excerpt === before.excerpt) data.excerpt = null;
    if (before.excerptKo && before.excerptKo === before.excerptVi && data.excerptKo === before.excerptKo) data.excerptKo = null;
    if (before.body && before.body === before.bodyVi && data.body === before.body) data.body = "";
    if (before.bodyKo && before.bodyKo === before.bodyVi && data.bodyKo === before.bodyKo) data.bodyKo = null;
    // the date is set once, the first time the post goes public
    await db
      .update(p)
      .set({ ...data, publishedAt: before.publishedAt ?? (data.published ? new Date() : null) })
      .where(eq(p.id, id));
  } else {
    await db.insert(p).values({ ...data, publishedAt: data.published ? new Date() : null });
  }
  updateTag(POSTS_TAG);
  await audit(auth.user.id, id ? "update" : "create", "post", id || null, { slug, published: data.published, photos: photos.length });
  redirect("/admin/blog/old?saved=1");
}

export async function deletePost(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  await db.delete(schema.posts).where(eq(schema.posts.id, id));
  updateTag(POSTS_TAG);
  await audit(auth.user.id, "delete", "post", id);
  redirect("/admin/blog/old?deleted=1");
}

/** Admin → Blog → "Link Facebook": one pasted link becomes a post (the Facebook post shown as it is); the title is optional. */
export async function createFromFacebook(prev: ActionState, form: FormData): Promise<ActionState> {
  const link = String(form.get("fbUrl") ?? "").trim();
  if (!link) return { errors: { fbUrl: "Dán link bài viết Facebook vào đây" }, message: "Chưa có link Facebook." };
  const title = String(form.get("title") ?? "").trim();
  const post = new FormData();
  for (const [key, value] of Object.entries({ slug: "", title, titleVi: title, body: "", bodyVi: "", photos: "[]", fbUrl: link })) post.set(key, value);
  if (form.get("published") === "on") post.set("published", "on");
  return savePost(prev, post);
}
