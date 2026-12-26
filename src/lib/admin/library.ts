import "server-only";
import { and, arrayContains, desc, eq, ilike, inArray, or, sql, type AnyColumn } from "drizzle-orm";
import { db, schema } from "@/db";
import { dropCached } from "@/lib/media-cache";
import { normalizeTags } from "@/lib/library-tags";

/**
 * Admin → Kho ảnh & video: every photo (table media) and uploaded clip (table video_files) in one list.
 * The listing never reads the bytes. Photos uploaded anywhere in the admin land here too.
 */
export type LibraryKind = "image" | "video";
export type LibraryItem = {
  kind: LibraryKind;
  id: string;
  /** what forms store: "/media/{id}/{slug}.webp" or "/media/{id}/{slug}.mp4" */
  path: string;
  /** small picture for the grid (photos: the ≤760px copy; videos: the clip itself) */
  thumb: string;
  name: string;
  tags: string[];
  width: number | null;
  height: number | null;
  /** bytes, videos only */
  size: number | null;
  source: string | null;
  createdAt: string;
};

const videoExt = (mime: string) => (mime === "video/webm" ? "webm" : "mp4");

export async function listLibrary(): Promise<LibraryItem[]> {
  const m = schema.media;
  const v = schema.videoFiles;
  const [photos, clips] = await Promise.all([
    db
      .select({
        id: m.id,
        slug: m.slug,
        alt: m.alt,
        altVi: m.altVi,
        tags: m.tags,
        width: m.width,
        height: m.height,
        source: m.source,
        createdAt: m.createdAt,
      })
      .from(m)
      .orderBy(desc(m.createdAt)),
    db
      .select({
        id: v.id,
        name: v.name,
        slug: v.slug,
        mime: v.mime,
        tags: v.tags,
        size: v.size,
        createdAt: v.createdAt,
      })
      .from(v)
      .orderBy(desc(v.createdAt)),
  ]);
  const items: LibraryItem[] = [
    ...photos.map((p) => ({
      kind: "image" as const,
      id: p.id,
      path: `/media/${p.id}/${p.slug}.webp`,
      thumb: `/media/${p.id}/${p.slug}.sm.webp`,
      name: p.altVi || p.alt || p.slug,
      tags: p.tags ?? [],
      width: p.width,
      height: p.height,
      size: null,
      source: p.source,
      createdAt: p.createdAt.toISOString(),
    })),
    ...clips.map((c) => {
      const path = `/media/${c.id}/${c.slug || "video"}.${videoExt(c.mime)}`;
      return {
        kind: "video" as const,
        id: c.id,
        path,
        thumb: path,
        name: c.name || c.slug || "video",
        tags: c.tags ?? [],
        width: null,
        height: null,
        size: c.size,
        source: null,
        createdAt: c.createdAt.toISOString(),
      };
    }),
  ];
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** `ARRAY['a','b']::text[]` — a JS array inside sql`` would be spread into separate parameters. */
const textArray = (tags: string[]) =>
  sql`ARRAY[${sql.join(
    tags.map((t) => sql`${t}`),
    sql`, `,
  )}]::text[]`;

/** Add tags to rows without losing the ones they have (used after an upload and for bulk tagging). */
export async function addTags(kind: LibraryKind, ids: string[], raw: string | string[]) {
  const tags = normalizeTags(raw);
  if (!tags.length || !ids.length) return;
  const table = kind === "image" ? schema.media : schema.videoFiles;
  await db
    .update(table)
    .set({
      tags: sql`array(select distinct t from unnest(${table.tags} || ${textArray(tags)}) as t order by t)`,
    })
    .where(inArray(table.id, ids));
}

export async function removeTags(kind: LibraryKind, ids: string[], raw: string | string[]) {
  const tags = normalizeTags(raw);
  if (!tags.length || !ids.length) return;
  const table = kind === "image" ? schema.media : schema.videoFiles;
  await db
    .update(table)
    .set({
      tags: sql`array(select t from unnest(${table.tags}) as t where not (t = any(${textArray(tags)})) order by t)`,
    })
    .where(inArray(table.id, ids));
}

/** Rename one item and replace its tags. For photos the name is the Vietnamese alt text. */
export async function updateItem(kind: LibraryKind, id: string, input: { name?: string; tags?: string | string[] }) {
  const name = input.name?.trim().slice(0, 160);
  const tags = input.tags === undefined ? undefined : normalizeTags(input.tags);
  if (kind === "image") {
    await db
      .update(schema.media)
      .set({
        ...(name !== undefined ? { altVi: name || null } : {}),
        ...(tags ? { tags } : {}),
      })
      .where(eq(schema.media.id, id));
  } else {
    await db
      .update(schema.videoFiles)
      .set({
        ...(name !== undefined ? { name: name || null } : {}),
        ...(tags ? { tags } : {}),
      })
      .where(eq(schema.videoFiles.id, id));
  }
}

/** Where the website shows this photo / clip — so nobody deletes a tour cover by accident. */
export async function usageOf(id: string): Promise<string[]> {
  const like = `%/media/${id}/%`;
  const has = (...cols: AnyColumn[]) => or(...cols.map((c) => ilike(c, like)));
  const s = schema;
  const [tours, days, clips, posts, gallery, arts, spots, blocks, home, studio] = await Promise.all([
    db.select({ name: s.services.nameVi }).from(s.services).where(has(s.services.image)),
    db
      .select({ name: s.services.nameVi, day: s.itineraryDays.dayNumber })
      .from(s.itineraryDays)
      .innerJoin(s.services, eq(s.services.id, s.itineraryDays.serviceId))
      .where(has(s.itineraryDays.image)),
    db.select({ name: s.videos.titleVi }).from(s.videos).where(has(s.videos.src, s.videos.poster)),
    db
      .select({ name: s.posts.titleVi })
      .from(s.posts)
      .where(or(has(s.posts.cover, s.posts.body, s.posts.bodyVi, s.posts.bodyKo), ilike(sql`${s.posts.photos}::text`, like))),
    db.select({ id: s.galleryPhotos.id }).from(s.galleryPhotos).where(has(s.galleryPhotos.src)),
    db.select({ name: s.destinations.nameVi }).from(s.destinations).where(or(eq(s.destinations.artId, id), eq(s.destinations.artMobileId, id))),
    db
      .select({
        name: s.destinationSpots.nameVi,
        dest: s.destinations.nameVi,
      })
      .from(s.destinationSpots)
      .innerJoin(s.destinations, eq(s.destinations.id, s.destinationSpots.destinationId))
      .where(eq(s.destinationSpots.mediaId, id)),
    db.select({ name: s.contentBlocks.title }).from(s.contentBlocks).where(has(s.contentBlocks.body, s.contentBlocks.bodyVi)),
    db.select({ id: s.siteSettings.id }).from(s.siteSettings).where(arrayContains(s.siteSettings.aboutPhotos, [id])),
    // Blog Studio points at library photos instead of copying them
    db
      .selectDistinct({ name: s.sites.name })
      .from(s.mediaAssets)
      .innerJoin(s.sites, eq(s.sites.id, s.mediaAssets.siteId))
      .where(and(eq(s.mediaAssets.storage, "library"), eq(s.mediaAssets.storageKey, id))),
  ]);
  return [
    ...tours.map((r) => `Tour: ${r.name}`),
    ...days.map((r) => `Lịch trình ngày ${r.day}: ${r.name}`),
    ...clips.map((r) => `Video: ${r.name}`),
    ...posts.map((r) => `Blog: ${r.name}`),
    ...(gallery.length ? [`Trang Hình ảnh (${gallery.length} ảnh)`] : []),
    ...arts.map((r) => `Ảnh bìa điểm đến: ${r.name}`),
    ...spots.map((r) => `Điểm đến ${r.dest}: ${r.name}`),
    ...blocks.map((r) => `Nội dung web: ${r.name}`),
    ...(home.length ? ["Ảnh trang chủ"] : []),
    ...studio.map((r) => `Thư viện Blog Studio: ${r.name}`),
  ];
}

/** Delete for good. Destination photos lose their picture (FK set null); text links elsewhere stop showing it. */
export async function deleteItems(kind: LibraryKind, ids: string[]) {
  if (!ids.length) return;
  if (kind === "image") {
    // the public gallery rows only point at the photo: drop them with it so /gallery has no empty frames
    for (const id of ids) await db.delete(schema.galleryPhotos).where(ilike(schema.galleryPhotos.src, `/media/${id}/%`));
    await db.delete(schema.media).where(inArray(schema.media.id, ids));
    await dropCached(ids.flatMap((id) => [`${id}.lg.webp`, `${id}.sm.webp`]));
  } else {
    await db.delete(schema.videoFiles).where(inArray(schema.videoFiles.id, ids));
    await dropCached(ids.map((id) => `${id}.video`));
  }
}
