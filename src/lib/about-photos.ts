import { eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { pick, type Locale } from "./i18n";
import type { MediaRef } from "./media-url";

export const ABOUT_PHOTOS_TAG = "about-photos";

/** Frames of the home page "about" collage, in the order site_settings.about_photos stores them. */
export const ABOUT_FRAMES = 4;

/**
 * The photos chosen in Admin → Ảnh trang chủ, in frame order: tall, small top, small bottom, big.
 * Empty when a frame has no photo (none chosen yet, or one was deleted from the library).
 */
export async function getAboutPhotos() {
  "use cache";
  cacheLife("hours");
  cacheTag(ABOUT_PHOTOS_TAG);
  const [row] = await db.select({ ids: schema.siteSettings.aboutPhotos }).from(schema.siteSettings).where(eq(schema.siteSettings.id, "site"));
  const ids = row?.ids ?? [];
  if (ids.length !== ABOUT_FRAMES) return [];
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
    .where(inArray(m.id, ids));
  const photos = ids.flatMap((id) => rows.find((r) => r.id === id) ?? []);
  return photos.length === ABOUT_FRAMES ? photos : [];
}

/** The collage in the visitor's language, or null: the home page then keeps its built-in two-photo layout. */
export async function getAboutCollage(locale: Locale, fallbackAlt: string): Promise<{ tall: MediaRef; small: MediaRef[]; big: MediaRef } | null> {
  const photos = (await getAboutPhotos()).map(({ altVi, altKo, ...p }) => ({ ...p, alt: pick(locale, p.alt, altVi, altKo) || fallbackAlt }));
  if (!photos.length) return null;
  const [tall, top, bottom, big] = photos;
  return { tall, small: [top, bottom], big };
}
