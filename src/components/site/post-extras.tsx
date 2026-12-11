"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { imgPath } from "@/lib/media-url";

const small = (src: string) => src.replace(/^(\/media\/.+)\.webp$/, "$1.sm.webp");
const SHOWN = 5;

/**
 * A blog post's album, laid out like a Facebook post: up to five tiles (the last one counts the rest),
 * each opening a full-screen viewer with keyboard, button and swipe navigation.
 */
export function PostPhotos({ locale, photos, title }: { locale: Locale; photos: string[]; title: string }) {
  const t = (en: string, vi: string, ko: string) => (locale === "vi" ? vi : locale === "ko" ? ko : en);
  const [open, setOpen] = useState<number | null>(null);
  const touch = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const total = photos.length;
  const move = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + total) % total)), [total]);
  const isOpen = open !== null;

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      else if (e.key === "ArrowRight") move(1);
      else if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [isOpen, move]);

  if (!total) return null;
  const tiles = photos.slice(0, SHOWN);
  const label = (i: number) => `${title} – ${t("photo", "ảnh", "사진")} ${i + 1}`;
  return (
    <>
      <ul className={`gb-album is-${tiles.length}`} aria-label={t("Photos", "Hình ảnh", "사진")}>
        {tiles.map((p, i) => (
          <li key={p}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`${t("Open photo", "Mở ảnh", "사진 열기")} ${i + 1} / ${total}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- database photo, already a sized WebP */}
              <img src={imgPath(tiles.length === 1 ? p : small(p))} alt={label(i)} loading="lazy" decoding="async" />
              {i === SHOWN - 1 && total > SHOWN && <span className="gb-album-more">+{total - SHOWN}</span>}
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <div
          className="gd-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={label(open)}
          onClick={(e) => e.target === e.currentTarget && setOpen(null)}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            touch.current = null;
            if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1);
          }}
        >
          <button ref={closeRef} type="button" className="gd-lb-close" onClick={() => setOpen(null)} aria-label={t("Close", "Đóng", "닫기")}>
            ×
          </button>
          <button type="button" className="gd-lb-nav is-prev" onClick={() => move(-1)} aria-label={t("Previous photo", "Ảnh trước", "이전 사진")}>
            ‹
          </button>
          <figure className="gd-lb-figure">
            {/* eslint-disable-next-line @next/next/no-img-element -- database photo, already a sized WebP */}
            <img key={photos[open]} src={imgPath(photos[open])} alt={label(open)} className="gd-lb-img" />
            <figcaption>
              <span className="gd-lb-count">
                {open + 1} / {total}
              </span>
            </figcaption>
          </figure>
          <button type="button" className="gd-lb-nav is-next" onClick={() => move(1)} aria-label={t("Next photo", "Ảnh tiếp", "다음 사진")}>
            ›
          </button>
        </div>
      )}
    </>
  );
}

type FbWindow = Window & { FB?: { XFBML: { parse: (el?: HTMLElement) => void } } };
const FB_LOCALE: Record<Locale, string> = { en: "en_US", vi: "vi_VN", ko: "ko_KR" };

/**
 * A public Facebook post shown as it is on Facebook. Facebook's script is loaded only on posts that have one,
 * and only when the frame is about to scroll into view. If the script does not draw the post within a few seconds
 * (blocked, or slow), Facebook's plain embed frame is used instead; a link to the post always stays underneath.
 */
export function FbPost({ locale, url }: { locale: Locale; url: string }) {
  const box = useRef<HTMLDivElement>(null);
  /** width of the plain frame; null while the script is still given its chance */
  const [frame, setFrame] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const drawn = () => !!el.querySelector("iframe");
    const plain = () => !drawn() && setFrame(Math.max(320, Math.min(el.clientWidth, 560)));
    const parse = () => (window as FbWindow).FB?.XFBML.parse(el);
    const load = () => {
      timer = setTimeout(plain, 5000);
      if ((window as FbWindow).FB) return parse();
      const known = document.getElementById("fb-sdk");
      if (known) return known.addEventListener("load", parse);
      if (!document.getElementById("fb-root")) document.body.appendChild(Object.assign(document.createElement("div"), { id: "fb-root" }));
      const s = document.createElement("script");
      s.id = "fb-sdk";
      s.async = true;
      s.crossOrigin = "anonymous";
      s.src = `https://connect.facebook.net/${FB_LOCALE[locale]}/sdk.js#xfbml=1&version=v21.0`;
      s.addEventListener("load", parse);
      s.addEventListener("error", plain);
      document.body.appendChild(s);
    };
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        load();
      },
      { rootMargin: "600px" },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      clearTimeout(timer);
    };
  }, [locale, url]);

  const link = (
    <a className="gb-fb-link" href={url} target="_blank" rel="noopener">
      {locale === "vi" ? "Xem bài viết này trên Facebook" : locale === "ko" ? "Facebook에서 이 게시물 보기" : "See this post on Facebook"} ↗
    </a>
  );
  return (
    <div ref={box} className="gb-fb">
      {frame === null ? (
        <div className="fb-post" data-href={url} data-width="auto" data-show-text="true">
          {link}
        </div>
      ) : (
        <div className="gb-fb-frame" style={{ width: frame }}>
          <iframe
            src={`https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(url)}&show_text=true&width=${frame}&locale=${FB_LOCALE[locale]}`}
            width={frame}
            height={820}
            title="Facebook"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
          />
          {link}
        </div>
      )}
    </div>
  );
}
