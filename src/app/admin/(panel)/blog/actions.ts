"use server";

import { and, eq, ne } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, optText, reqText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";
import { slugify } from "@/lib/media-url";
import { cleanFbUrl, cleanPhotos, POSTS_TAG } from "@/lib/posts";

const input = z.object({
  slug: z.string().trim().max(80),
  title: reqText("Nhập tiêu đề tiếng Anh", 160),
  titleVi: reqText("Nhập tiêu đề tiếng Việt", 160),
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
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Bài viết cần tiêu đề và nội dung bằng tiếng Việt và tiếng Anh — xem các ô báo đỏ." };
  let photos: string[] = [];
  try {
    photos = cleanPhotos(JSON.parse(parsed.data.photos || "[]"));
  } catch {
    // not a list: no album
  }
  const fbUrl = await cleanFbUrl(parsed.data.fbUrl);
  if (parsed.data.fbUrl && !fbUrl) return { errors: { fbUrl: "Đây không phải link bài viết Facebook (https://www.facebook.com/…)" }, message: "Link Facebook chưa đúng." };
  if (!photos.length && !fbUrl && (!parsed.data.body || !parsed.data.bodyVi)) {
    return {
      errors: { ...(parsed.data.body ? {} : { body: "Nhập nội dung tiếng Anh" }), ...(parsed.data.bodyVi ? {} : { bodyVi: "Nhập nội dung tiếng Việt" }) },
      message: "Bài viết cần nội dung tiếng Việt và tiếng Anh — hoặc thêm album ảnh / link bài Facebook.",
    };
  }
  const id = String(form.get("id") ?? "");
  // the address comes from what was typed, else from the English title
  const slug = slugify(parsed.data.slug || parsed.data.title);
  const p = schema.posts;
  const [taken] = await db
    .select({ id: p.id })
    .from(p)
    .where(id ? and(eq(p.slug, slug), ne(p.id, id)) : eq(p.slug, slug))
    .limit(1);
  if (taken) return { errors: { slug: "Địa chỉ này đã dùng cho bài khác" }, message: "Địa chỉ bài viết bị trùng." };

  const data = { ...parsed.data, slug, photos, fbUrl };
  if (id) {
    const [before] = await db.select({ publishedAt: p.publishedAt }).from(p).where(eq(p.id, id));
    if (!before) return { message: "Bài viết không tồn tại." };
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
  redirect("/admin/blog?saved=1");
}

export async function deletePost(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  await db.delete(schema.posts).where(eq(schema.posts.id, id));
  updateTag(POSTS_TAG);
  await audit(auth.user.id, "delete", "post", id);
  redirect("/admin/blog?deleted=1");
}
