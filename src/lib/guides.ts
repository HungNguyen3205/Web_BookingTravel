import { asc, eq, inArray } from "drizzle-orm";
import sharp from "sharp";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { pick, type Locale } from "./i18n";
import type { MediaRef } from "./media-url";

export const GUIDES_TAG = "guides";

/**
 * The destination guides and their stops, with photo metadata (never the bytes).
 * Cached in server memory (portrait posters included); admin edits call updateTag(GUIDES_TAG) so the site changes at once.
 */
export async function getGuides() {
  "use cache";
  cacheLife("hours");
  cacheTag(GUIDES_TAG);

  const { destinations, destinationSpots, media } = schema;
  const [dests, spots] = await Promise.all([
    db.select().from(destinations).where(eq(destinations.active, true)).orderBy(asc(destinations.sortOrder), asc(destinations.name)),
    db.select().from(destinationSpots).orderBy(asc(destinationSpots.destinationId), asc(destinationSpots.sortOrder)),
  ]);
  const ids = [...new Set([...dests.flatMap((d) => [d.artId, d.artMobileId]), ...spots.map((s) => s.mediaId)].filter((id): id is string => !!id))];
  const photos = ids.length
    ? await db
        .select({
          id: media.id,
          slug: media.slug,
          width: media.width,
          height: media.height,
          thumbWidth: media.thumbWidth,
          thumbHeight: media.thumbHeight,
          alt: media.alt,
          altVi: media.altVi,
          altKo: media.altKo,
          credit: media.credit,
        })
        .from(media)
        .where(inArray(media.id, ids))
    : [];
  const byId = new Map(photos.map((p) => [p.id, p]));
  // Tiny blurred copies (~0.5 KB, inlined in the page) of each guide's cover: the home hero paints them
  // at once, so the visitor never looks at an empty dark box while the full poster downloads.
  const coverOf = (d: (typeof dests)[number]) => d.artId ?? spots.find((s) => s.destinationId === d.id && s.mediaId)?.mediaId ?? null;
  const coverIds = [...new Set(dests.map(coverOf).filter((id): id is string => !!id))];
  const thumbs = coverIds.length ? await db.select({ id: media.id, thumb: media.thumb }).from(media).where(inArray(media.id, coverIds)) : [];
  const blurById = new Map(
    await Promise.all(
      thumbs.map(async (row) => {
        try {
          const tiny = await sharp(new Uint8Array(row.thumb)).resize({ width: 32 }).webp({ quality: 45 }).toBuffer();
          return [row.id, `data:image/webp;base64,${tiny.toString("base64")}`] as const;
        } catch {
          return [row.id, null] as const;
        }
      }),
    ),
  );
  return dests.map((d) => ({
    ...d,
    coverBlur: blurById.get(coverOf(d) ?? "") ?? null,
    art: d.artId ? (byId.get(d.artId) ?? null) : null,
    artMobile: d.artMobileId ? (byId.get(d.artMobileId) ?? null) : null,
    spots: spots.filter((s) => s.destinationId === d.id).map((s) => ({ ...s, photo: s.mediaId ? (byId.get(s.mediaId) ?? null) : null })),
  }));
}

type RawPhoto = NonNullable<Awaited<ReturnType<typeof getGuides>>[number]["art"]>;
const photoFor = (locale: Locale, p: RawPhoto | null, fallbackAlt: string): MediaRef | null =>
  p && { id: p.id, slug: p.slug, width: p.width, height: p.height, thumbWidth: p.thumbWidth, thumbHeight: p.thumbHeight, alt: pick(locale, p.alt, p.altVi, p.altKo) || fallbackAlt, credit: p.credit };

/** One guide in the visitor's language. `cover` = the poster, or the first stop's photo while there is no poster yet. */
export function viewGuide(locale: Locale, g: Awaited<ReturnType<typeof getGuides>>[number]) {
  const name = pick(locale, g.name, g.nameVi, g.nameKo);
  const spots = g.spots.map((s) => {
    const spotName = pick(locale, s.name, s.nameVi, s.nameKo);
    return {
      id: s.id,
      name: spotName,
      kicker: pick(locale, s.kicker, s.kickerVi, s.kickerKo),
      body: pick(locale, s.body, s.bodyVi, s.bodyKo),
      photo: photoFor(locale, s.photo, `${spotName}, ${name}`),
    };
  });
  const art = photoFor(locale, g.art, name);
  return {
    id: g.id,
    name,
    tagline: pick(locale, g.tagline, g.taglineVi, g.taglineKo),
    intro: pick(locale, g.intro, g.introVi, g.introKo),
    distance: pick(locale, g.distance, g.distanceVi, g.distanceKo),
    art,
    /** true when the poster already shows the name — don't print it over the picture */
    artHasTitle: !!art && g.artHasTitle,
    cover: art ?? spots.find((s) => s.photo)?.photo ?? null,
    /** portrait poster for phones (9:16), or null: phones then show the landscape cover */
    coverMobile: photoFor(locale, g.artMobile, name),
    /** data: URI of a tiny blurred copy of the cover, shown until the real picture arrives */
    coverBlur: g.coverBlur,
    spots,
  };
}
export type GuideView = ReturnType<typeof viewGuide>;

export async function getGuideViews(locale: Locale) {
  return (await getGuides()).map((g) => viewGuide(locale, g));
}
