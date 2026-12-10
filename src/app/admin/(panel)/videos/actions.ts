"use server";

import { eq, like } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, optText, reqText, type ActionState } from "@/lib/admin/action";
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
  title: reqText("Nhập tiêu đề tiếng Anh", 120),
  titleVi: reqText("Nhập tiêu đề tiếng Việt", 120),
  titleKo: optText(120),
  place: optText(80),
  placeVi: optText(80),
  placeKo: optText(80),
  serviceId: optText(60),
  active: checkbox,
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

/** Uploaded files nothing points at any more (video replaced or deleted). */
async function dropUnusedFile(src: string | null) {
  const id = /^\/media\/([0-9a-f]{16})\//.exec(src ?? "")?.[1];
  if (!id) return;
  const [used] = await db.select({ id: schema.videos.id }).from(schema.videos).where(like(schema.videos.src, `/media/${id}/%`)).limit(1);
  if (!used) await db.delete(schema.videoFiles).where(eq(schema.videoFiles.id, id));
}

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
  const values = { ...data, youtube: data.src ? null : yt, facebook: data.src || yt ? null : data.facebook };
  const id = String(form.get("id") ?? "");
  if (id) {
    const [before] = await db.select({ src: schema.videos.src }).from(schema.videos).where(eq(schema.videos.id, id));
    if (!before) return { message: "Video không tồn tại." };
    await db.update(schema.videos).set(values).where(eq(schema.videos.id, id));
    if (before.src !== values.src) await dropUnusedFile(before.src);
  } else {
    await db.insert(schema.videos).values(values);
  }
  updateTag(VIDEOS_TAG);
  await audit(auth.user.id, id ? "update" : "create", "video", id || null, { title: values.titleVi, active: values.active });
  redirect("/admin/videos?saved=1");
}

export async function deleteVideo(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  const [gone] = await db.delete(schema.videos).where(eq(schema.videos.id, id)).returning({ src: schema.videos.src });
  if (gone) await dropUnusedFile(gone.src);
  updateTag(VIDEOS_TAG);
  await audit(auth.user.id, "delete", "video", id);
  redirect("/admin/videos?deleted=1");
}
