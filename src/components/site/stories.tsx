"use client";

import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { stories, storyCategories, type Story, type StoryCategory } from "@/lib/stories";
import { Icon } from "./icons";

type Filter = "all" | StoryCategory;

const Play = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />
  </svg>
);
const Pause = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
  </svg>
);
const Speaker = ({ muted }: { muted: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
    <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" strokeLinejoin="round" />
    {muted ? <path d="m15.5 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}
  </svg>
);
const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
    <path d={dir === "left" ? "m14.5 6-6 6 6 6" : "m9.5 6 6 6-6 6"} />
  </svg>
);

/**
 * Horizontal reel of vertical story cards (Redwell-style):
 * category chips, ‹ › paging, self-hosted videos autoplay muted while on screen,
 * one card at a time can play sound; Facebook videos open in a player.
 */
export function Stories({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const [filter, setFilter] = useState<Filter>("all");
  const [edges, setEdges] = useState({ start: true, end: false });
  const [soundOn, setSoundOn] = useState<string | null>(null);
  const [fbOpen, setFbOpen] = useState<Story | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const shown = stories.filter((s) => filter === "all" || s.category === filter);
  const label = (o: { en: string; vi: string; ko: string }) => t(o.en, o.vi, o.ko);

  const updateEdges = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: 0 });
    updateEdges();
    el.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      el.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [filter, updateEdges]);

  const page = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector<HTMLElement>(".story");
    if (!el || !card) return;
    const step = card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
    el.scrollBy({ left: dir * step * Math.max(1, Math.floor(el.clientWidth / step)), behavior: "smooth" });
  };

  const filters: [Filter, string][] = [
    ["all", t("All", "Tất cả", "전체")],
    ...storyCategories.map((c) => [c.id, label(c)] as [Filter, string]),
  ];

  return (
    <>
      <div className="stories-head">
        <div>
          <p className="eyebrow reveal">
            {t("STORIES FROM THE ROAD", "CÂU CHUYỆN TRÊN MỖI CUNG ĐƯỜNG", "길 위의 이야기")}
          </p>
          <h2 className="reveal">
            {locale === "vi" ? (
              <>
                Khám phá miền Trung qua <em>từng khoảnh khắc</em>
              </>
            ) : locale === "ko" ? (
              <>
                <em>순간순간</em>으로 만나는 베트남 중부
              </>
            ) : (
              <>
                Central Vietnam, <em>one moment</em> at a time
              </>
            )}
          </h2>
        </div>
        <div className="stories-aside reveal">
          <p>
            {t(
              "Real moments filmed by Mr. Lam on the road — lantern nights, misty passes and the smiles of travellers from all over the world.",
              "Những khoảnh khắc thật do anh Lâm ghi lại trên đường đi — đêm đèn lồng, con đèo mờ sương và nụ cười của du khách khắp thế giới.",
              "람 기사님이 길 위에서 직접 담은 진짜 순간들 — 등불의 밤, 안개 낀 고개, 그리고 세계 각지 여행자들의 미소.",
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

      <div className="story-filters reveal" role="group" aria-label={t("Filter stories", "Lọc câu chuyện", "스토리 필터")}>
        {filters.map(([id, text]) => (
          <button key={id} type="button" className={filter === id ? "active" : undefined} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {text}
          </button>
        ))}
      </div>

      <div className="story-track" ref={track}>
        {shown.map((s, i) => (
          <StoryCard
            key={`${filter}-${s.id}`}
            story={s}
            index={i}
            locale={locale}
            soundOn={soundOn === s.id}
            onSound={(on) => setSoundOn(on ? s.id : null)}
            onFacebook={() => setFbOpen(s)}
          />
        ))}
      </div>

      {fbOpen?.facebook && (
        <div className="story-modal" role="dialog" aria-modal="true" aria-label={label(fbOpen.title)} onClick={() => setFbOpen(null)}>
          <div className="story-modal-box" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="story-close" onClick={() => setFbOpen(null)} aria-label={t("Close", "Đóng", "닫기")}>
              ×
            </button>
            <iframe
              src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(fbOpen.facebook)}&show_text=false&autoplay=true`}
              title={label(fbOpen.title)}
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </>
  );
}

function StoryCard({
  story: s,
  index,
  locale,
  soundOn,
  onSound,
  onFacebook,
}: {
  story: Story;
  index: number;
  locale: Locale;
  soundOn: boolean;
  onSound: (on: boolean) => void;
  onFacebook: () => void;
}) {
  const t = translator(locale);
  const label = (o: { en: string; vi: string; ko: string }) => t(o.en, o.vi, o.ko);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const category = storyCategories.find((c) => c.id === s.category);

  // Autoplay (muted) while most of the card is on screen; pause when it leaves.
  useEffect(() => {
    const v = video.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.6) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: [0, 0.6] },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (video.current) video.current.muted = !soundOn;
  }, [soundOn]);

  const toggle = () => {
    if (s.facebook && !s.video) return onFacebook();
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <article className={`story${s.video ? " has-video" : ""}${playing ? " playing" : ""}`} style={{ "--i": index } as React.CSSProperties}>
      <div className="story-media">
        {s.video ? (
          <video
            ref={video}
            src={s.video}
            poster={imgPath(s.poster)}
            muted
            loop
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
        ) : (
          <Image src={imgPath(s.poster)} alt="" fill sizes="(max-width: 650px) 78vw, 340px" className="kenburns" />
        )}
      </div>
      <div className="story-shade" />
      <span className="story-tag">{category ? label(category) : ""}</span>
      {s.video && (
        <button
          type="button"
          className="story-sound"
          onClick={() => {
            onSound(!soundOn);
            video.current?.play().catch(() => {});
          }}
          aria-label={soundOn ? t("Mute", "Tắt tiếng", "음소거") : t("Unmute", "Bật tiếng", "소리 켜기")}
          aria-pressed={soundOn}
        >
          <Speaker muted={!soundOn} />
        </button>
      )}
      {(s.video || s.facebook) && (
        <button type="button" className="story-play" onClick={toggle} aria-label={playing ? t("Pause", "Tạm dừng", "일시정지") : t("Play", "Phát", "재생")}>
          {playing ? <Pause /> : <Play />}
        </button>
      )}
      <div className="story-copy">
        <h3>{label(s.title)}</h3>
        <Link className="story-cta" href={href(locale, "tours", `/${s.book}`)}>
          {label(s.cta)} <Icon name="arrow" />
        </Link>
      </div>
    </article>
  );
}
