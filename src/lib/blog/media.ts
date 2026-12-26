import { createHash } from "node:crypto";
import { and, count, desc, eq, ilike, inArray, isNotNull, or, sql } from "drizzle-orm";
import sharp from "sharp";
import { db, schema } from "@/db";
import { BlogError, need, notFound, type Access } from "./access";
import { assetIds, type DocNode } from "./doc";
import type { RenderAsset } from "./render";
import { storageFor } from "./storage";
import type { ArticleData, AssetView } from "./types";

/** Photos of a website: checked and re-encoded on the server, stored through the adapter, private until an article using them is public. */
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const FORMATS = ["jpeg", "png", "webp", "avif", "heif", "gif"];
type Asset = typeof schema.mediaAssets.$inferSelect;

export const assetView = (a: Asset): AssetView => ({
  id: a.id,
  filename: a.filename,
  alt: a.alt,
  width: a.width,
  height: a.height,
  smWidth: a.smWidth,
  isPublic: a.isPublic,
  createdAt: a.createdAt.toISOString(),
});
/** Permanent address of a photo. Access is decided on each request, so it never expires. */
export const assetUrl = (id: string, size: "lg" | "sm" = "lg", origin = "") => `${origin}/blog-media/${id}/${size}.webp`;
export const renderAsset = (a: Pick<Asset, "id" | "width" | "height" | "smWidth">, origin = ""): RenderAsset => ({
  src: assetUrl(a.id, "lg", origin),
  small: assetUrl(a.id, "sm", origin),
  smWidth: a.smWidth,
  width: a.width,
  height: a.height,
});

export async function uploadAsset(access: Access, bytes: Uint8Array, filename: string, alt = ""): Promise<AssetView> {
  need(access, "media");
  if (!bytes.byteLength) throw new BlogError(422, "empty", "File ảnh trống.");
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new BlogError(413, "too_large", "Ảnh quá lớn (tối đa 20 MB).");
  let large, small;
  try {
    const meta = await sharp(bytes).metadata();
    if (!FORMATS.includes(meta.format ?? "")) throw new Error("format"); // by content, never by the name or type the browser claims
    const base = sharp(bytes, { failOn: "error", limitInputPixels: 80_000_000 }).rotate();
    [large, small] = await Promise.all([
      base.clone().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true }),
      base.clone().resize({ width: 760, height: 1520, fit: "inside", withoutEnlargement: true }).webp({ quality: 74 }).toBuffer({ resolveWithObject: true }),
    ]);
  } catch {
    throw new BlogError(415, "bad_image", "File này không phải ảnh hợp lệ. Chỉ nhận JPG, PNG, WebP, AVIF, GIF.");
  }
  const a = schema.mediaAssets;
  const storage = storageFor();
  const storageKey = `${access.site.id}/${createHash("sha256").update(bytes).digest("hex").slice(0, 32)}`;
  const same = and(eq(a.siteId, access.site.id), eq(a.storage, storage.name), eq(a.storageKey, storageKey));
  const [known] = await db.select().from(a).where(same);
  if (known) return assetView(known); // the same file again: one copy
  await storage.put(`${storageKey}-lg.webp`, large.data, "image/webp");
  await storage.put(`${storageKey}-sm.webp`, small.data, "image/webp");
  await db
    .insert(a)
    .values({
      siteId: access.site.id,
      storage: storage.name,
      storageKey,
      filename: filename.replace(/[\u0000-\u001f<>]/g, "").slice(0, 160) || "anh",
      size: large.data.byteLength + small.data.byteLength,
      width: large.info.width,
      height: large.info.height,
      smWidth: small.info.width,
      alt: alt.trim().slice(0, 300),
      createdBy: access.userId,
    })
    .onConflictDoNothing();
  const [row] = await db.select().from(a).where(same);
  return assetView(row);
}

export async function listAssets(access: Access, q = "", page = 1, perPage = 40) {
  need(access, "read");
  const a = schema.mediaAssets;
  const like = `%${q.trim().replace(/[%_\\]/g, "\\$&")}%`;
  const where = and(eq(a.siteId, access.site.id), q.trim() ? or(ilike(a.filename, like), ilike(a.alt, like)) : undefined);
  const [rows, [total]] = await Promise.all([
    db.select().from(a).where(where).orderBy(desc(a.createdAt), desc(a.id)).limit(perPage).offset((page - 1) * perPage),
    db.select({ n: count() }).from(a).where(where),
  ]);
  return { items: rows.map(assetView), total: total.n };
}

/** The home website may also use the photos already in Admin → Kho ảnh & video: a row pointing at the photo, no second copy. */
export async function importLibraryPhoto(access: Access, mediaId: string): Promise<AssetView> {
  need(access, "media");
  if (!access.site.isHome) throw notFound();
  const m = schema.media;
  const [photo] = await db.select({ id: m.id, slug: m.slug, alt: m.altVi, width: m.width, height: m.height, thumbWidth: m.thumbWidth }).from(m).where(eq(m.id, mediaId));
  if (!photo) throw notFound("Không tìm thấy ảnh trong kho.");
  const a = schema.mediaAssets;
  await db
    .insert(a)
    .values({ siteId: access.site.id, storage: "library", storageKey: photo.id, filename: `${photo.slug}.webp`, width: photo.width, height: photo.height, smWidth: photo.thumbWidth, alt: photo.alt ?? "", createdBy: access.userId })
    .onConflictDoNothing();
  const [row] = await db.select().from(a).where(and(eq(a.siteId, access.site.id), eq(a.storage, "library"), eq(a.storageKey, photo.id)));
  return assetView(row);
}

export async function readAsset(id: string) {
  const [row] = await db.select().from(schema.mediaAssets).where(eq(schema.mediaAssets.id, id));
  return row ?? null;
}
export async function assetBytes(a: Asset, size: "lg" | "sm"): Promise<Uint8Array | null> {
  if (a.storage !== "library") return storageFor(a.storage).get(`${a.storageKey}-${size}.webp`);
  const m = schema.media;
  const [row] = await db.select({ bytes: size === "sm" ? m.thumb : m.data }).from(m).where(eq(m.id, a.storageKey));
  return row ? new Uint8Array(row.bytes) : null;
}

/** Rows of the given ids that belong to this website — the check that stops one customer using another's private photo. */
export async function siteAssets(siteId: string, ids: string[]) {
  if (!ids.length) return new Map<string, Asset>();
  const a = schema.mediaAssets;
  const rows = await db.select().from(a).where(and(eq(a.siteId, siteId), inArray(a.id, ids)));
  return new Map(rows.map((r) => [r.id, r]));
}

const idsOf = (d: { contentJson: DocNode; coverAssetId: string | null; seo: { shareAssetId?: string | null } }) =>
  [...assetIds(d.contentJson), d.coverAssetId, d.seo?.shareAssetId].filter((x): x is string => !!x);
export const articleAssetIds = (d: Pick<ArticleData, "contentJson" | "coverAssetId" | "seo">) => [...new Set(idsOf(d))];

type Tx = Pick<typeof db, "select" | "update">;
/** After publishing / taking down: a photo is public exactly while some live article of the site shows it. */
export async function syncPublicAssets(tx: Tx, siteId: string) {
  const { articles, articleRevisions, mediaAssets: a } = schema;
  const live = await tx
    .select({ data: articleRevisions.data })
    .from(articles)
    .innerJoin(articleRevisions, eq(articleRevisions.id, articles.publishedRevisionId))
    .where(and(eq(articles.siteId, siteId), isNotNull(articles.publishedRevisionId)));
  const ids = [...new Set(live.flatMap((r) => articleAssetIds(r.data)))];
  const used = ids.length ? inArray(a.id, ids) : sql`false`;
  await tx.update(a).set({ isPublic: sql`${used}` }).where(and(eq(a.siteId, siteId), sql`${a.isPublic} <> (${used})`));
}

export async function updateAsset(access: Access, id: string, alt: string) {
  need(access, "media");
  const a = schema.mediaAssets;
  const [row] = await db.update(a).set({ alt: alt.trim().slice(0, 300) }).where(and(eq(a.id, id), eq(a.siteId, access.site.id))).returning();
  if (!row) throw notFound("Không tìm thấy ảnh.");
  return assetView(row);
}

/** A photo still used by an article (working copy or live) cannot be deleted. */
export async function deleteAsset(access: Access, id: string) {
  need(access, "media");
  const { mediaAssets: a, articles, articleRevisions } = schema;
  const [row] = await db.select().from(a).where(and(eq(a.id, id), eq(a.siteId, access.site.id)));
  if (!row) throw notFound("Không tìm thấy ảnh.");
  const drafts = await db.select({ title: articles.title, contentJson: articles.contentJson, coverAssetId: articles.coverAssetId, seo: articles.seo }).from(articles).where(eq(articles.siteId, access.site.id));
  const live = await db
    .select({ data: articleRevisions.data })
    .from(articles)
    .innerJoin(articleRevisions, eq(articleRevisions.id, articles.publishedRevisionId))
    .where(eq(articles.siteId, access.site.id));
  const used = [...drafts, ...live.map((l) => l.data)].filter((d) => idsOf(d).includes(id)).map((d) => d.title || "Chưa có tiêu đề");
  if (used.length) throw new BlogError(409, "in_use", `Ảnh đang dùng trong bài: ${[...new Set(used)].slice(0, 5).join(", ")}. Gỡ ảnh khỏi bài trước khi xóa.`);
  await db.delete(a).where(eq(a.id, id));
  if (row.storage === "library") return;
  // copies made for another website share the file: remove it with the last row
  const [{ n }] = await db.select({ n: count() }).from(a).where(and(eq(a.storage, row.storage), eq(a.storageKey, row.storageKey)));
  if (!n) for (const size of ["lg", "sm"]) await storageFor(row.storage).remove(`${row.storageKey}-${size}.webp`);
}
