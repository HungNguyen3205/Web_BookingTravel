import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { db, schema } from "@/db";
import { AuthError, audit, getCurrentUser } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { ABOUT_PHOTOS_TAG } from "@/lib/about-photos";
import { addTags } from "@/lib/admin/library";
import { downloadImage, MAX_UPLOAD_BYTES, saveMedia } from "@/lib/media";
import { normalizeTags } from "@/lib/library-tags";
import { slugify } from "@/lib/media-url";

/** Uploaded clips are short vertical videos; bigger files belong on YouTube / Facebook (paste the link instead). */
const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };

/**
 * Admin uploads for tours and videos: stores the file in the database and answers with the URL to save
 * in the form (services.image, itinerary_days.image, videos.poster, videos.src).
 *   kind=image → table media        → { path: "/media/{id}/{slug}.webp" }   (file or a link: website, Google Drive)
 *   kind=video → table video_files  → { path: "/media/{id}/{slug}.mp4" }
 * A route handler (not a Server Action) so files of many MB fit; outside /admin so the proxy does not buffer it.
 * Nothing is attached here: the form that called it saves the path. Every upload is also kept in
 * Admin → Kho ảnh & video; `tags` ("biển, hội an") labels it there. The answer carries { kind, id } too.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  try {
    if (!user) throw new AuthError("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
    if (!can(user.role, "services") && !can(user.role, "content")) throw new AuthError("Bạn không có quyền tải tệp lên.");
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 401 });
  }

  const form = await request.formData();
  const kind = form.get("kind");
  const file = form.get("file");
  const url = String(form.get("url") ?? "").trim();
  const label = String(form.get("label") ?? "").trim().slice(0, 120);
  const tags = String(form.get("tags") ?? "");
  const picked = file instanceof File && file.size > 0 ? file : null;

  if (kind === "video") {
    if (!picked) return Response.json({ error: "Chọn một file video (.mp4)." }, { status: 400 });
    const ext = VIDEO_TYPES[picked.type];
    if (!ext) return Response.json({ error: "Chỉ nhận video MP4 (H.264) hoặc WebM. Video quay bằng iPhone (.mov) hãy xuất sang MP4 trước." }, { status: 400 });
    if (picked.size > MAX_VIDEO_BYTES) return Response.json({ error: "Video quá lớn (tối đa 60 MB). Video dài hãy đăng lên YouTube / Facebook rồi dán link." }, { status: 400 });
    const bytes = new Uint8Array(await picked.arrayBuffer());
    const id = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    const slug = slugify(label || picked.name.replace(/\.[^.]+$/, ""));
    await db
      .insert(schema.videoFiles)
      .values({ id, mime: picked.type, size: bytes.byteLength, data: bytes, name: label || picked.name, slug })
      .onConflictDoNothing();
    await addTags("video", [id], tags);
    const path = `/media/${id}/${slug}.${ext}`;
    await audit(user!.id, "upload", "video_file", id, { source: picked.name, size: bytes.byteLength });
    return Response.json({ ok: true, path, kind: "video", id });
  }

  if (kind !== "image") return Response.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  let bytes: Uint8Array;
  let source: string;
  try {
    if (picked) {
      if (picked.size > MAX_UPLOAD_BYTES) throw new Error("Ảnh quá lớn (tối đa 25 MB).");
      bytes = new Uint8Array(await picked.arrayBuffer());
      source = picked.name;
    } else if (url) {
      bytes = await downloadImage(url);
      source = url;
    } else throw new Error("Chọn một file ảnh hoặc dán link ảnh.");
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
  // a cropped / edited copy of a stored photo (from = its media id) keeps its name, alt texts, credit and tags
  const from = String(form.get("from") ?? "");
  const [orig] = /^[0-9a-f]{16}$/.test(from)
    ? await db.select({ slug: schema.media.slug, alt: schema.media.alt, altVi: schema.media.altVi, altKo: schema.media.altKo, credit: schema.media.credit, tags: schema.media.tags }).from(schema.media).where(eq(schema.media.id, from)).limit(1)
    : [];
  const slug = orig && !label ? orig.slug : slugify(label || (picked ? picked.name.replace(/\.[^.]+$/, "") : "photo"));
  let id: string;
  try {
    id = await saveMedia(bytes, orig ? { slug, alt: orig.alt ?? (label || null), altVi: orig.altVi, altKo: orig.altKo, credit: orig.credit, source: `edited:${from}` } : { slug, alt: label || null, source });
  } catch {
    return Response.json({ error: "File này không đọc được như một ảnh (hỗ trợ JPG, PNG, WebP, AVIF)." }, { status: 400 });
  }
  await addTags("image", [id], orig ? [...orig.tags, ...normalizeTags(tags)] : tags);
  revalidateTag(ABOUT_PHOTOS_TAG, { expire: 0 }); // home page collage, chosen by tag
  await audit(user!.id, "upload", "media", id, { source: orig ? `edited:${from}` : source });
  return Response.json({ ok: true, path: `/media/${id}/${slug}.webp`, kind: "image", id });
}
