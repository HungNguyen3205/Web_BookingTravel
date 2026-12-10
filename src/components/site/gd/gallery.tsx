"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GALLERY_CATEGORIES, type GalleryCategory, type GalleryPhoto } from "@/lib/gallery";
import { translator, type Locale } from "@/lib/i18n";

const STEP = 24;

/**
 * Photo gallery: category chips, a masonry grid (CSS columns, sized from each photo's real ratio so nothing jumps
 * while loading) that reveals photos in batches, and a full-screen viewer with keyboard, button and swipe navigation.
 */
export function Gallery({ locale, photos: galleryPhotos }: { locale: Locale; photos: GalleryPhoto[] }) {
  const t = translator(locale);
  const [cat, setCat] = useState<GalleryCategory | "all">("all");
  const [shown, setShown] = useState(STEP);
  const [open, setOpen] = useState<number | null>(null);

  const labels: Record<GalleryCategory | "all", string> = {
    all: t("All", "Tất cả", "전체"),
    places: t("Destinations", "Điểm đến", "여행지"),
    guests: t("Our guests", "Khoảnh khắc cùng khách", "고객과 함께"),
    car: t("Private cars", "Xe riêng & đưa đón", "전용 차량"),
  };
  const photos = useMemo(() => (cat === "all" ? galleryPhotos : galleryPhotos.filter((p) => p.cat === cat)), [cat, galleryPhotos]);
  const count = (c: GalleryCategory | "all") => (c === "all" ? galleryPhotos.length : galleryPhotos.filter((p) => p.cat === c).length);
  const visible = photos.slice(0, shown);

  return (
    <section className="gd-sec gd-gallery-sec">
      <div className="gd-wrap">
        <div className="gd-chips gd-gallery-chips" role="group" aria-label={t("Filter photos", "Lọc ảnh", "사진 필터")}>
          {(["all", ...GALLERY_CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              className="gd-chip"
              aria-pressed={cat === c}
              onClick={() => {
                setCat(c);
                setShown(STEP);
              }}
            >
              {labels[c]}
              <span>{count(c)}</span>
            </button>
          ))}
        </div>

        <ul className="gd-gallery" aria-label={labels[cat]}>
          {visible.map((p, i) => {
            const cap = p.cap;
            return (
              <li key={p.src} className="gd-gallery-item">
                <button
                  type="button"
                  className="gd-gallery-btn"
                  onClick={() => setOpen(i)}
                  aria-label={`${t("Open photo", "Mở ảnh", "사진 열기")} ${i + 1}${cap ? ` – ${cap}` : ""}`}
                >
                  <Image
                    src={p.src}
                    alt={cap ?? labels[p.cat]}
                    width={p.w}
                    height={p.h}
                    sizes="(max-width: 719px) 50vw, (max-width: 1179px) 33vw, 300px"
                    placeholder={p.blur ? "blur" : "empty"}
                    blurDataURL={p.blur ?? undefined}
                  />
                  {cap && <span className="gd-gallery-cap">{cap}</span>}
                </button>
              </li>
            );
          })}
        </ul>

        {shown < photos.length && (
          <div className="gd-gallery-more">
            <button type="button" className="gd-btn is-outline" onClick={() => setShown((n) => n + STEP)}>
              {t("Show more photos", "Xem thêm ảnh", "사진 더 보기")} <span>({photos.length - shown})</span>
            </button>
          </div>
        )}
      </div>

      {open !== null && (
        <Lightbox
          locale={locale}
          index={open}
          total={photos.length}
          photo={photos[open]}
          caption={photos[open].cap ?? labels[photos[open].cat]}
          onClose={() => setOpen(null)}
          onMove={(d) => {
            const next = (open + d + photos.length) % photos.length;
            if (next >= shown) setShown(next + 1);
            setOpen(next);
          }}
        />
      )}
    </section>
  );
}

function Lightbox({
  locale,
  index,
  total,
  photo,
  caption,
  onClose,
  onMove,
}: {
  locale: Locale;
  index: number;
  total: number;
  photo: GalleryPhoto;
  caption: string;
  onClose: () => void;
  onMove: (delta: number) => void;
}) {
  const t = translator(locale);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touch = useRef<number | null>(null);

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onMove(1);
      else if (e.key === "ArrowLeft") onMove(-1);
    },
    [onClose, onMove],
  );

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKey]);

  return (
    <div
      className="gd-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={caption}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 50) onMove(dx < 0 ? 1 : -1);
      }}
    >
      <button ref={closeRef} type="button" className="gd-lb-close" onClick={onClose} aria-label={t("Close", "Đóng", "닫기")}>
        ×
      </button>
      <button type="button" className="gd-lb-nav is-prev" onClick={() => onMove(-1)} aria-label={t("Previous photo", "Ảnh trước", "이전 사진")}>
        ‹
      </button>
      <figure className="gd-lb-figure">
        <Image
          key={photo.src}
          src={photo.src}
          alt={caption}
          width={photo.w}
          height={photo.h}
          sizes="100vw"
          placeholder={photo.blur ? "blur" : "empty"}
          blurDataURL={photo.blur ?? undefined}
          className="gd-lb-img"
        />
        <figcaption>
          <span>{caption}</span>
          <span className="gd-lb-count">
            {index + 1} / {total}
          </span>
        </figcaption>
      </figure>
      <button type="button" className="gd-lb-nav is-next" onClick={() => onMove(1)} aria-label={t("Next photo", "Ảnh tiếp", "다음 사진")}>
        ›
      </button>
    </div>
  );
}
