"use server";

import { eq, inArray, min } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { db, schema } from "@/db";
import { guard, type ActionState } from "@/lib/admin/action";
import { audit } from "@/lib/auth/dal";
import { GALLERY_CATEGORIES, isGalleryCategory } from "@/lib/gallery";
import { GALLERY_TAG } from "@/lib/gallery-data";

/** Put photos that were just uploaded (/api/admin/upload → "/media/{id}/{slug}.webp") at the top of the gallery. */
export async function addGalleryPhotos(paths: string[], category: string): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  if (!isGalleryCategory(category)) return { message: "Chọn nhóm ảnh." };
  const wanted = paths
    .map((path) => ({ path, id: /^\/media\/([0-9a-f]{16})\/[\w-]+\.webp$/.exec(path)?.[1] }))
    .filter((p): p is { path: string; id: string } => !!p.id)
    .slice(0, 60);
  if (!wanted.length) return { message: "Chưa có ảnh nào được tải lên." };
  const m = schema.media;
  const rows = await db
    .select({ id: m.id, width: m.width, height: m.height, thumb: m.thumb })
    .from(m)
    .where(inArray(m.id, wanted.map((p) => p.id)));
  const byId = new Map(rows.map((r) => [r.id, r]));
  // new photos go first: above the current first position
  const [{ top }] = await db.select({ top: min(schema.galleryPhotos.sortOrder) }).from(schema.galleryPhotos);
  const first = (top ?? 0) - wanted.length;
  const values = await Promise.all(
    wanted.flatMap(({ path, id }, i) => {
      const photo = byId.get(id);
      if (!photo) return [];
      return [
        sharp(new Uint8Array(photo.thumb))
          .resize({ width: 16 })
          .webp({ quality: 40 })
          .toBuffer()
          .then(
            (tiny): string | null => `data:image/webp;base64,${tiny.toString("base64")}`,
            () => null,
          )
          .then((blur) => ({ src: path, width: photo.width, height: photo.height, blur, category, sortOrder: first + i })),
      ];
    }),
  );
  if (!values.length) return { message: "Không tìm thấy ảnh vừa tải lên." };
  const added = await db.insert(schema.galleryPhotos).values(values).onConflictDoNothing().returning({ id: schema.galleryPhotos.id });
  updateTag(GALLERY_TAG);
  await audit(auth.user.id, "create", "gallery_photo", null, { count: added.length, category });
  refresh();
  return { ok: true, message: added.length ? `Đã thêm ${added.length} ảnh vào thư viện.` : "Những ảnh này đã có trong thư viện." };
}

const edit = z.object({
  category: z.enum(GALLERY_CATEGORIES),
  caption: z.string().trim().max(120),
  captionVi: z.string().trim().max(120),
  captionKo: z.string().trim().max(120),
});

export async function updateGalleryPhoto(id: number, input: { category: string; caption: string; captionVi: string; captionKo: string }): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const parsed = edit.safeParse(input);
  if (!parsed.success) return { message: "Chú thích tối đa 120 ký tự." };
  const d = parsed.data;
  await db
    .update(schema.galleryPhotos)
    .set({ category: d.category, caption: d.caption || null, captionVi: d.captionVi || null, captionKo: d.captionKo || null })
    .where(eq(schema.galleryPhotos.id, id));
  updateTag(GALLERY_TAG);
  refresh();
  return { ok: true, message: "Đã lưu." };
}

/** Remove a photo from the gallery. An uploaded picture's stored bytes go too when nothing else on the site uses them. */
export async function removeGalleryPhoto(id: number): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const [gone] = await db.delete(schema.galleryPhotos).where(eq(schema.galleryPhotos.id, id)).returning({ src: schema.galleryPhotos.src });
  const mediaId = /^\/media\/([0-9a-f]{16})\//.exec(gone?.src ?? "")?.[1];
  if (gone && mediaId) {
    const s = schema;
    const uses = await Promise.all([
      db.select({ n: s.services.id }).from(s.services).where(eq(s.services.image, gone.src)).limit(1),
      db.select({ n: s.itineraryDays.id }).from(s.itineraryDays).where(eq(s.itineraryDays.image, gone.src)).limit(1),
      db.select({ n: s.videos.id }).from(s.videos).where(eq(s.videos.poster, gone.src)).limit(1),
      db.select({ n: s.destinations.id }).from(s.destinations).where(eq(s.destinations.artId, mediaId)).limit(1),
      db.select({ n: s.destinationSpots.id }).from(s.destinationSpots).where(eq(s.destinationSpots.mediaId, mediaId)).limit(1),
    ]);
    // a blog post may use the photo as its cover or inside its text
    const posts = await db.select({ cover: s.posts.cover, body: s.posts.body, bodyVi: s.posts.bodyVi, bodyKo: s.posts.bodyKo }).from(s.posts);
    const inPosts = posts.some((p) => [p.cover, p.body, p.bodyVi, p.bodyKo].some((text) => text?.includes(mediaId)));
    if (!inPosts && uses.every((u) => u.length === 0)) await db.delete(s.media).where(eq(s.media.id, mediaId));
  }
  updateTag(GALLERY_TAG);
  await audit(auth.user.id, "delete", "gallery_photo", String(id), { src: gone?.src });
  refresh();
  return { ok: true, message: "Đã gỡ ảnh khỏi thư viện." };
}
