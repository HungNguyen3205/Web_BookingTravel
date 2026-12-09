import { mediaSrc, mediaSrcSet, type MediaRef } from "@/lib/media-url";

/**
 * A photo from the database: plain <img> with the two stored sizes in srcset. These are already
 * optimized WebP files with immutable URLs, so next/image would only re-encode them a second time.
 */
export function GuidePhoto({
  photo,
  sizes,
  className,
  eager = false,
  decorative = false,
}: {
  photo: MediaRef;
  sizes: string;
  className?: string;
  eager?: boolean;
  /** the same picture is described elsewhere on the page */
  decorative?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={mediaSrc(photo)}
      srcSet={mediaSrcSet(photo)}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={decorative ? "" : photo.alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
    />
  );
}
