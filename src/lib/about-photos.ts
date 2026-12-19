import { arrayContains, desc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { pick, type Locale } from "./i18n";
import { HOME_ABOUT_TAG } from "./library-tags";
import type { MediaRef } from "./media-url";

export const ABOUT_PHOTOS_TAG = "about-photos";

/** The collage has exactly four frames: one tall, two small wide ones beside it, one big wide one below. */
const FRAMES = 4;

/** Metadata of the newest four photos labelled HOME_ABOUT_TAG in Admin → Kho ảnh & video, in upload order. */
async function getAboutPhotos() {
  "use cache";
  cacheLife("hours");
  cacheTag(ABOUT_PHOTOS_TAG);
  const m = schema.media;
  const rows = await db
    .select({
      id: m.id,
      slug: m.slug,
      width: m.width,
      height: m.height,
      thumbWidth: m.thumbWidth,
      thumbHeight: m.thumbHeight,
      alt: m.alt,
      altVi: m.altVi,
      altKo: m.altKo,
      credit: m.credit,
    })
    .from(m)
    .where(arrayContains(m.tags, [HOME_ABOUT_TAG]))
    .orderBy(desc(m.createdAt))
    .limit(FRAMES);
  return rows.reverse();
}

/**
 * Photos for the home page "about" collage: the first upright photo takes the tall frame, the last of the
 * others the big one. Null until four photos carry the tag.
 */
export async function getAboutCollage(locale: Locale, fallbackAlt: string): Promise<{ tall: MediaRef; small: MediaRef[]; big: MediaRef } | null> {
  const photos = (await getAboutPhotos()).map(({ altVi, altKo, ...p }) => ({ ...p, alt: pick(locale, p.alt, altVi, altKo) || fallbackAlt }));
  if (photos.length < FRAMES) return null;
  const tall = photos.find((p) => p.height > p.width) ?? photos[0];
  const rest = photos.filter((p) => p !== tall);
  return { tall, small: rest.slice(0, 2), big: rest[2] };
}
