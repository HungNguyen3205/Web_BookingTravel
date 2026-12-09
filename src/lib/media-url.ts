/**
 * Public URLs of photos stored in the database (table `media`), shared by server and client code.
 * /media/{id}/{slug}.webp     — full size (≤ 2000px)
 * /media/{id}/{slug}.sm.webp  — ≤ 760px copy
 * The id is a content hash, so these URLs are cached by browsers forever.
 */
export type MediaRef = {
  id: string;
  slug: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
  alt: string;
  credit: string | null;
};

export const mediaSrc = (m: Pick<MediaRef, "id" | "slug">, size: "lg" | "sm" = "lg") =>
  `/media/${m.id}/${m.slug}${size === "sm" ? ".sm" : ""}.webp`;

/** srcset for <img>: the small copy and the full one. */
export const mediaSrcSet = (m: MediaRef) => `${mediaSrc(m, "sm")} ${m.thumbWidth}w, ${mediaSrc(m)} ${m.width}w`;

/** "Cầu Vàng – Bà Nà" → "cau-vang-ba-na" (URL file name for image SEO). */
export function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "photo"
  );
}

/** A stored image reference → its URL: "places/hue.jpg" lives in /public/images, "/media/…" is a photo in the database. */
export const imgPath = (p: string) => (p.startsWith("/") || /^https?:/.test(p) ? p : `/images/${p}`);
