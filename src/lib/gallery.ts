// Photo gallery: shapes shared by server and client. The photos live in the database (table gallery_photos,
// edited in Admin → Thư viện ảnh); lib/gallery-data.ts reads them.
export const GALLERY_CATEGORIES = ["places", "guests", "car"] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];
export const isGalleryCategory = (v: unknown): v is GalleryCategory => typeof v === "string" && (GALLERY_CATEGORIES as readonly string[]).includes(v);

/** One photo in the visitor's language. cat: places = scenery, guests = trips with our guests, car = private cars. */
export type GalleryPhoto = { src: string; w: number; h: number; cat: GalleryCategory; cap: string | null; blur: string | null };
