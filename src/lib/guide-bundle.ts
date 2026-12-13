// Shared by the admin (Điểm đến → Nhập gói ảnh) and scripts/guide-bundle.ts — no "server-only" marker.
import { gunzipSync, gzipSync } from "node:zlib";
import { and, eq, inArray, isNull, not, or, like } from "drizzle-orm";
import { db, schema } from "@/db";
import { seedGuides } from "@/db/guide-seed";

/**
 * A "photo bundle" carries the destination photos (and the tours' database cover photos) from one database to another (local PC → server)
 * without putting a single image in the code repository: one .json.gz file, uploaded once in the admin.
 */
type BundleMedia = Omit<typeof schema.media.$inferSelect, "data" | "thumb" | "createdAt"> & { data: string; thumb: string };
/** spot null = the destination's poster; `mobile` = its portrait poster for phones */
type BundleLink = { destination: string; spot: number | null; mediaId: string; artHasTitle?: boolean; mobile?: boolean };
/** a tour whose photo is a database photo (services.image = /media/{id}/{slug}.webp) */
type TourLink = { service: string; mediaId: string };
type Bundle = { version: 1; media: BundleMedia[]; links: BundleLink[]; tours?: TourLink[] };

const mediaIdOf = (image: string | null) => image?.match(/^\/media\/([0-9a-f]{16})\//)?.[1];

export async function exportGuideBundle(): Promise<Uint8Array> {
  const dests = await db
    .select({ id: schema.destinations.id, artId: schema.destinations.artId, artMobileId: schema.destinations.artMobileId, artHasTitle: schema.destinations.artHasTitle })
    .from(schema.destinations);
  const spots = await db.select({ destination: schema.destinationSpots.destinationId, spot: schema.destinationSpots.sortOrder, mediaId: schema.destinationSpots.mediaId }).from(schema.destinationSpots);
  const links: BundleLink[] = [
    ...dests.filter((d) => d.artId).map((d) => ({ destination: d.id, spot: null, mediaId: d.artId!, artHasTitle: d.artHasTitle })),
    ...dests.filter((d) => d.artMobileId).map((d) => ({ destination: d.id, spot: null, mediaId: d.artMobileId!, mobile: true })),
    ...spots.filter((s) => s.mediaId).map((s) => ({ destination: s.destination, spot: s.spot, mediaId: s.mediaId! })),
  ];
  const tours: TourLink[] = (await db.select({ id: schema.services.id, image: schema.services.image }).from(schema.services)).flatMap((t) => {
    const mediaId = mediaIdOf(t.image);
    return mediaId ? [{ service: t.id, mediaId }] : [];
  });
  const ids = [...new Set([...links, ...tours].map((l) => l.mediaId))];
  const rows = ids.length ? await db.select().from(schema.media).where(inArray(schema.media.id, ids)) : [];
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- createdAt is dropped on purpose
  const media = rows.map(({ data, thumb, createdAt, ...rest }) => ({
    ...rest,
    data: Buffer.from(data).toString("base64"),
    thumb: Buffer.from(thumb).toString("base64"),
  }));
  return gzipSync(JSON.stringify({ version: 1, media, links, tours } satisfies Bundle));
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
    if (l.spot === null && l.mobile) {
      const base = eq(schema.destinations.id, l.destination);
      const r = await db
        .update(schema.destinations)
        .set({ artMobileId: l.mediaId })
        .where(overwrite ? base : and(base, isNull(schema.destinations.artMobileId)))
        .returning({ id: schema.destinations.id });
      attached += r.length;
    } else if (l.spot === null) {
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
  for (const t of bundle.tours ?? []) {
    const m = bundle.media.find((x) => x.id === t.mediaId);
    if (!m) continue;
    const image = `/media/${m.id}/${m.slug}.webp`;
    // a tour keeps a database photo the admin chose, unless overwriting
    const base = eq(schema.services.id, t.service);
    const where = overwrite ? base : and(base, or(isNull(schema.services.image), not(like(schema.services.image, "/media/%"))));
    attached += (await db.update(schema.services).set({ image }).where(where).returning({ id: schema.services.id })).length;
  }
  return { photos: bundle.media.length, attached };
}
