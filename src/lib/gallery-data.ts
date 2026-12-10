import { asc, desc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { isGalleryCategory, type GalleryPhoto } from "./gallery";
import { pick, type Locale } from "./i18n";

export const GALLERY_TAG = "gallery";

/** Every gallery photo in admin order (newest first within the same position). Cached; the admin refreshes it. */
export async function getGalleryRows() {
  "use cache";
  cacheLife("hours");
  cacheTag(GALLERY_TAG);
  const g = schema.galleryPhotos;
  return db.select().from(g).orderBy(asc(g.sortOrder), desc(g.id));
}

export async function getGallery(locale: Locale): Promise<GalleryPhoto[]> {
  return (await getGalleryRows()).map((r) => ({
    src: r.src,
    w: r.width,
    h: r.height,
    cat: isGalleryCategory(r.category) ? r.category : "places",
    cap: pick(locale, r.caption, r.captionVi, r.captionKo) || null,
    blur: r.blur,
  }));
}
