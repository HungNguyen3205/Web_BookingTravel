"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import type { Video } from "@/lib/videos";
import { Icon } from "./icons";

type L3 = { en: string; vi: string; ko: string };

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />
  </svg>
);
const Speaker = ({ muted }: { muted: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
    <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" strokeLinejoin="round" />
    {muted ? <path d="m15.5 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}
  </svg>
);
const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
    <path d={dir === "left" ? "m14.5 6-6 6 6 6" : "m9.5 6 6 6-6 6"} />
  </svg>
);

/**
 * Reels-style video strip: cards autoplay muted while on screen with a progress line;
 * tapping one opens a full-screen player (sound on, ‹ › / swipe / arrow keys, book button).
 */
export function VideoReel({ locale, videos, heading = true }: { locale: Locale; videos: Video[]; heading?: boolean }) {
  const t = translator(locale);
  const label = (o: L3) => t(o.en, o.vi, o.ko);
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [open, setOpen] = useState<number | null>(null);
  const [broken, setBroken] = useState<string[]>([]);
  const list = videos.filter((v) => !broken.includes(v.id));

  const updateEdges = useCallback(() => {
    const el = track.current;
    if (el) setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    updateEdges();
    el.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      el.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [updateEdges]);

  const page = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector<HTMLElement>(".vcard");
    if (!el || !card) return;
    const step = card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
    el.scrollBy({ left: dir * step * Math.max(1, Math.floor(el.clientWidth / step)), behavior: "smooth" });
  };

  return (
    <div className="vreel">
      {heading && (
        <div className="stories-head">
          <div>
            <p className="eyebrow light reveal">
              <span className="line" />
              {t("WATCH THE JOURNEY", "XEM HÀNH TRÌNH", "영상으로 미리 떠나요")}
            </p>
            <h2 className="reveal">
              {locale === "vi" ? (
                <>
                  Xem trước, <em>đi thật</em> sau
                </>
              ) : locale === "ko" ? (
                <>
                  먼저 보고, <em>직접</em> 떠나세요
                </>
              ) : (
                <>
                  Watch first, <em>then go</em>
                </>
              )}
            </h2>
          </div>
          <div className="stories-aside reveal">
            <p>
              {t(
                "Tap any video to watch with sound. Swipe to the next one — like your favourite app.",
                "Chạm vào video để xem có tiếng. Vuốt để sang video tiếp — như ứng dụng bạn vẫn dùng.",
                "영상을 탭하면 소리와 함께 크게 볼 수 있어요. 옆으로 넘기면 다음 영상!",
              )}
            </p>
            <div className="stories-nav">
              <button type="button" onClick={() => page(-1)} disabled={edges.start} aria-label={t("Previous", "Trước", "이전")}>
                <Chevron dir="left" />
              </button>
              <button type="button" onClick={() => page(1)} disabled={edges.end} aria-label={t("Next", "Tiếp", "다음")}>
                <Chevron dir="right" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="story-track vtrack" ref={track}>
        {list.map((v, i) => (
          <VideoCard key={v.id} video={v} index={i} label={label} watch={t("Watch", "Xem", "재생")} onOpen={() => setOpen(i)} onBroken={() => setBroken((b) => [...b, v.id])} />
        ))}
      </div>

      {open !== null && list[open] && <Player locale={locale} list={list} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}

function VideoCard({ video: v, index, label, watch, onOpen, onBroken }: { video: Video; index: number; label: (o: L3) => string; watch: string; onOpen: () => void; onBroken: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [progress, setProgress] = useState(0);
  // The clip is only attached once its card comes near the screen: the home page lists ~20 clips, and asking the
  // server for all of them at load made the first visit slow.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  // play muted while most of the card is visible
  useEffect(() => {
    const el = ref.current;
    if (!el || !near || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.intersectionRatio >= 0.6 ? el.play().catch(() => {}) : el.pause()), { threshold: [0, 0.6] });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  return (
    <button type="button" className="vcard" style={{ "--i": index } as React.CSSProperties} onClick={onOpen} aria-label={label(v.title) ? `${watch}: ${label(v.title)}` : `${watch} ${index + 1}`}>
      {v.src ? (
        <video
          ref={ref}
          src={near ? v.src : undefined}
          poster={v.poster}
          muted
          loop
          playsInline
          preload={v.poster ? "none" : "metadata"}
          onError={onBroken}
          onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- poster may live in /videos, outside next/image's static set
        <img src={v.poster} alt="" className="kenburns" onError={onBroken} />
      )}
      <span className="vcard-shade" />
      <span className="vcard-place">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z" fill="currentColor" />
          <circle cx="12" cy="9.5" r="2.5" fill="#0008" />
        </svg>
        {label(v.place)}
      </span>
      <span className="vcard-play">
        <PlayIcon />
      </span>
      {label(v.title) && <span className="vcard-title">{label(v.title)}</span>}
      <span className="vcard-bar">
        <i style={{ transform: `scaleX(${progress})` }} />
      </span>
    </button>
  );
}

function Player({ locale, list: videos, index, onIndex, onClose }: { locale: Locale; list: Video[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const t = translator(locale);
  const v = videos[index];
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const go = useCallback((d: number) => onIndex((index + d + videos.length) % videos.length), [index, onIndex, videos.length]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === "ArrowDown") go(1);
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [go, onClose]);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <div
      className="vplayer"
      role="dialog"
      aria-modal="true"
      aria-label={t(v.title.en, v.title.vi, v.title.ko)}
      onClick={onClose}
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const s = touch.current;
        if (!s) return;
        const dx = e.changedTouches[0].clientX - s.x,
          dy = e.changedTouches[0].clientY - s.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 50) go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : dy < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <button type="button" className="vp-close" onClick={onClose} aria-label={t("Close", "Đóng", "닫기")}>
        ×
      </button>
      <button type="button" className="vp-nav prev" onClick={(e) => (e.stopPropagation(), go(-1))} aria-label={t("Previous", "Trước", "이전")}>
        <Chevron dir="left" />
      </button>
      <div className="vp-stage" onClick={(e) => e.stopPropagation()} key={v.id}>
        <div className="vp-frame">
          {v.src ? (
            <>
              <video
                ref={ref}
                src={v.src}
                poster={v.poster}
                autoPlay
                playsInline
                muted={muted}
                onClick={toggle}
                onPlay={() => setPaused(false)}
                onPause={() => setPaused(true)}
                onEnded={() => go(1)}
                onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
              />
              {paused && (
                <span className="vp-paused" aria-hidden="true">
                  <PlayIcon />
                </span>
              )}
              <button type="button" className="vp-mute" onClick={() => setMuted((m) => !m)} aria-label={muted ? t("Unmute", "Bật tiếng", "소리 켜기") : t("Mute", "Tắt tiếng", "음소거")}>
                <Speaker muted={muted} />
              </button>
              <span className="vp-bar">
                <i style={{ transform: `scaleX(${progress})` }} />
              </span>
            </>
          ) : v.youtube ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${v.youtube}?autoplay=1&playsinline=1&rel=0&modestbranding=1`}
              title={t(v.title.en, v.title.vi, v.title.ko)}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : v.facebook ? (
            <iframe
              src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(v.facebook)}&show_text=false&autoplay=true`}
              title={t(v.title.en, v.title.vi, v.title.ko)}
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : null}
        </div>
        <div className="vp-info">
          <small>
            {index + 1} / {videos.length} · {t(v.place.en, v.place.vi, v.place.ko)}
          </small>
          {t(v.title.en, v.title.vi, v.title.ko) && <b>{t(v.title.en, v.title.vi, v.title.ko)}</b>}
          <Link className="button small" href={href(locale, "tours", v.book ? `/${v.book}` : "")} onClick={onClose}>
            {t("See this trip", "Xem chuyến đi này", "이 투어 보기")} <Icon name="arrow" />
          </Link>
        </div>
      </div>
      <button type="button" className="vp-nav next" onClick={(e) => (e.stopPropagation(), go(1))} aria-label={t("Next", "Tiếp", "다음")}>
        <Chevron dir="right" />
      </button>
    </div>
  );
}
