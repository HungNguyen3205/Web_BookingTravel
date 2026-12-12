"use server";

import { eq, inArray, min } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, optText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";
import { VIDEOS_TAG } from "@/lib/video-data";

/** "https://youtu.be/ID", "…/shorts/ID", "…watch?v=ID" or a bare ID → ID. undefined = not a YouTube link. */
function youtubeId(raw: string) {
  const v = raw.trim();
  if (/^[\w-]{11}$/.test(v)) return v;
  return /(?:youtu\.be\/|\/shorts\/|\/embed\/|[?&]v=)([\w-]{11})/.exec(v)?.[1];
}

const input = z.object({
  src: optText(200),
  youtube: optText(200),
  facebook: optText(400),
  poster: optText(200),
  // titles are optional: one typed title serves both languages, none = the clip shows without a caption
  title: z.string().trim().max(120, "Tối đa 120 ký tự").optional().default(""),
  titleVi: z.string().trim().max(120, "Tối đa 120 ký tự").optional().default(""),
  titleKo: optText(120),
  place: optText(80),
  placeVi: optText(80),
  placeKo: optText(80),
  serviceId: optText(60),
  active: checkbox,
});

export async function saveVideo(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const parsed = input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  const data = parsed.data;

  const yt = data.youtube ? youtubeId(data.youtube) : null;
  if (yt === undefined) return { errors: { youtube: "Link YouTube không đúng — dán link video hoặc Shorts." }, message: "Link YouTube không đúng." };
  if (data.facebook && !/^https:\/\/([\w-]+\.)?(facebook\.com|fb\.watch)\//.test(data.facebook))
    return { errors: { facebook: "Dán link đầy đủ của video Facebook (https://www.facebook.com/…)." }, message: "Link Facebook không đúng." };
  if (data.src && !/^\/(media|videos)\/[\w./-]+\.(mp4|webm)$/.test(data.src)) return { errors: { src: "File video không hợp lệ." }, message: "File video không hợp lệ." };
  if (!data.src && !yt && !data.facebook) return { message: "Cần một nguồn video: tải file MP4 lên, hoặc dán link YouTube / Facebook." };
  if (!data.src && !yt && !data.poster) return { errors: { poster: "Video Facebook cần một ảnh bìa." }, message: "Video Facebook cần một ảnh bìa." };

  // one source per video: an uploaded file wins, then YouTube, then Facebook
  const values = {
    ...data,
    title: data.title || data.titleVi,
    titleVi: data.titleVi || data.title,
    youtube: data.src ? null : yt,
    facebook: data.src || yt ? null : data.facebook,
  };
  const id = String(form.get("id") ?? "");
  if (id) {
    const [done] = await db.update(schema.videos).set(values).where(eq(schema.videos.id, id)).returning({ id: schema.videos.id });
    if (!done) return { message: "Video không tồn tại." };
  } else {
    // a new video goes first on the website
    const [{ top }] = await db.select({ top: min(schema.videos.sortOrder) }).from(schema.videos);
    await db.insert(schema.videos).values({ ...values, sortOrder: (top ?? 1) - 1 });
  }
  updateTag(VIDEOS_TAG);
  await audit(auth.user.id, id ? "update" : "create", "video", id || null, { title: values.titleVi, active: values.active });
  redirect("/admin/videos?saved=1");
}

export async function deleteVideo(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  // the uploaded file stays in Kho ảnh & video
  await db.delete(schema.videos).where(eq(schema.videos.id, id));
  updateTag(VIDEOS_TAG);
  await audit(auth.user.id, "delete", "video", id);
  redirect("/admin/videos?deleted=1");
}

/* ---------- the list page: many at once, order, show / hide ---------- */

const VIDEO_PATH = /^\/media\/[0-9a-f]{16}\/[\w-]+\.(mp4|webm)$/;

/**
 * Uploaded clips ("/media/{id}/{slug}.mp4", from /api/admin/upload or picked in Kho) become videos on the
 * website, first in the list, in the order given. No caption needed; a clip already listed is skipped.
 */
export async function addVideos(paths: string[]): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const wanted = [...new Set(paths.filter((p) => VIDEO_PATH.test(p)))].slice(0, 100);
  if (!wanted.length) return { message: "Chưa có video nào được tải lên." };
  const listed = await db.select({ src: schema.videos.src }).from(schema.videos).where(inArray(schema.videos.src, wanted));
  const fresh = wanted.filter((p) => !listed.some((l) => l.src === p));
  if (!fresh.length) return { ok: true, message: "Những video này đã có trong danh sách." };
  const [{ top }] = await db.select({ top: min(schema.videos.sortOrder) }).from(schema.videos);
  const first = (top ?? 0) - fresh.length;
  await db.insert(schema.videos).values(fresh.map((src, i) => ({ src, title: "", titleVi: "", sortOrder: first + i })));
  updateTag(VIDEOS_TAG);
  await audit(auth.user.id, "create", "video", null, { count: fresh.length });
  refresh();
  return { ok: true, message: `Đã thêm ${fresh.length} video lên đầu danh sách${fresh.length < wanted.length ? ` (bỏ qua ${wanted.length - fresh.length} video đã có)` : ""}.` };
}

/** The whole list in its new order (first = shown first on the website). */
export async function reorderVideos(ids: string[]): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const list = ids.filter((id) => typeof id === "string").slice(0, 1000);
  await db.transaction(async (tx) => {
    for (const [i, id] of list.entries()) await tx.update(schema.videos).set({ sortOrder: (i + 1) * 10 }).where(eq(schema.videos.id, id));
  });
  updateTag(VIDEOS_TAG);
  await audit(auth.user.id, "update", "video_order", null, { count: list.length });
  return { ok: true, message: "Đã lưu thứ tự — website đã cập nhật." };
}

export async function setVideoActive(id: string, active: boolean): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  await db.update(schema.videos).set({ active }).where(eq(schema.videos.id, id));
  updateTag(VIDEOS_TAG);
  await audit(auth.user.id, "update", "video", id, { active });
  return { ok: true, message: active ? "Video đã hiện trên website." : "Đã ẩn video khỏi website." };
}

/** Take videos off the website; uploaded files stay in Kho ảnh & video. */
export async function removeVideos(ids: string[]): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const list = ids.filter((id) => typeof id === "string").slice(0, 500);
  if (!list.length) return { message: "Chưa chọn video nào." };
  await db.delete(schema.videos).where(inArray(schema.videos.id, list));
  updateTag(VIDEOS_TAG);
  await audit(auth.user.id, "delete", "video", null, { count: list.length });
  return { ok: true, message: `Đã gỡ ${list.length} video khỏi website (file vẫn còn trong Kho).` };
}
