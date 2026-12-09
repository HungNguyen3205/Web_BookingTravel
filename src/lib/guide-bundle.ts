// Shared by the admin (Điểm đến → Nhập gói ảnh) and scripts/guide-bundle.ts — no "server-only" marker.
import { gunzipSync, gzipSync } from "node:zlib";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { seedGuides } from "@/db/guide-seed";

/**
 * A "photo bundle" carries the destination photos from one database to another (local PC → server)
 * without putting a single image in the code repository: one .json.gz file, uploaded once in the admin.
 */
type BundleMedia = Omit<typeof schema.media.$inferSelect, "data" | "thumb" | "createdAt"> & { data: string; thumb: string };
type BundleLink = { destination: string; spot: number | null; mediaId: string; artHasTitle?: boolean };
type Bundle = { version: 1; media: BundleMedia[]; links: BundleLink[] };

export async function exportGuideBundle(): Promise<Uint8Array> {
  const dests = await db.select({ id: schema.destinations.id, artId: schema.destinations.artId, artHasTitle: schema.destinations.artHasTitle }).from(schema.destinations);
  const spots = await db.select({ destination: schema.destinationSpots.destinationId, spot: schema.destinationSpots.sortOrder, mediaId: schema.destinationSpots.mediaId }).from(schema.destinationSpots);
  const links: BundleLink[] = [
    ...dests.filter((d) => d.artId).map((d) => ({ destination: d.id, spot: null, mediaId: d.artId!, artHasTitle: d.artHasTitle })),
    ...spots.filter((s) => s.mediaId).map((s) => ({ destination: s.destination, spot: s.spot, mediaId: s.mediaId! })),
  ];
  const ids = [...new Set(links.map((l) => l.mediaId))];
  const rows = ids.length ? await db.select().from(schema.media).where(inArray(schema.media.id, ids)) : [];
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- createdAt is dropped on purpose
  const media = rows.map(({ data, thumb, createdAt, ...rest }) => ({
    ...rest,
    data: Buffer.from(data).toString("base64"),
    thumb: Buffer.from(thumb).toString("base64"),
  }));
  return gzipSync(JSON.stringify({ version: 1, media, links } satisfies Bundle));
}

/**
 * Store the bundle's photos and attach them to the matching destination / stop.
 * Only empty slots are filled unless `overwrite` is set, so photos changed in the admin are kept.
 */
export async function importGuideBundle(gz: Uint8Array, { overwrite = false } = {}) {
  let bundle: Bundle;
  try {
    bundle = JSON.parse(gunzipSync(gz).toString("utf8"));
  } catch {
    throw new Error("File không phải gói ảnh hợp lệ (.json.gz).");
  }
  if (bundle?.version !== 1 || !Array.isArray(bundle.media) || !Array.isArray(bundle.links)) throw new Error("Gói ảnh không đúng định dạng.");

  await seedGuides(db);
  for (const m of bundle.media) {
    if (!/^[0-9a-f]{16}$/.test(m.id)) continue;
    await db
      .insert(schema.media)
      .values({ ...m, data: Buffer.from(m.data, "base64"), thumb: Buffer.from(m.thumb, "base64") })
      .onConflictDoNothing();
  }
  let attached = 0;
  for (const l of bundle.links) {
    if (l.spot === null) {
      const where = overwrite ? eq(schema.destinations.id, l.destination) : and(eq(schema.destinations.id, l.destination), isNull(schema.destinations.artId));
      const r = await db
        .update(schema.destinations)
        .set({ artId: l.mediaId, ...(l.artHasTitle !== undefined ? { artHasTitle: l.artHasTitle } : {}) })
        .where(where)
        .returning({ id: schema.destinations.id });
      attached += r.length;
    } else {
      const base = and(eq(schema.destinationSpots.destinationId, l.destination), eq(schema.destinationSpots.sortOrder, l.spot));
      const r = await db
        .update(schema.destinationSpots)
        .set({ mediaId: l.mediaId })
        .where(overwrite ? base : and(base, isNull(schema.destinationSpots.mediaId)))
        .returning({ id: schema.destinationSpots.id });
      attached += r.length;
    }
  }
  return { photos: bundle.media.length, attached };
}
