"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { GuideView } from "@/lib/guides";
import { translator, type Locale } from "@/lib/i18n";
import { mediaSrcSet } from "@/lib/media-url";
import { Icon } from "../icons";
import { GuidePhoto } from "./photo";

const SLIDE_MS = 7500;

type Item = Pick<GuideView, "id" | "name" | "tagline" | "distance" | "cover" | "coverMobile" | "coverBlur" | "artHasTitle"> & { spots: string[]; to: string };

/**
 * Home hero: the four destination posters full screen, one after another — a slow dreamy dissolve
 * (fade + soft blur) and a gentle zoom, the caption rising in after each change. Destination tabs at the
 * bottom right (with a progress line) let the visitor pick one; swipe on phones. Pauses while hovered,
 * while a tab has focus and while the browser tab is hidden. No motion for prefers-reduced-motion.
 * Phones (portrait): the portrait poster (9:16) when the destination has one, full width from the top, its foot
 * melting into navy; otherwise the whole landscape poster sits on a blurred copy of itself, so the painted name is never cut.
 */
export function GuideCinema({ locale, items, consult }: { locale: Locale; items: Item[]; consult: string }) {
  const t = translator(locale);
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const touchX = useRef<number | null>(null);
  // The other posters sit inside the viewport (only hidden), so "lazy" would not hold them back: they are
  // added once the page has finished loading, leaving the whole connection to the first poster.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const arm = () => setReady(true);
    if (document.readyState === "complete") {
      const timer = window.setTimeout(arm, 0);
      return () => window.clearTimeout(timer);
    }
    window.addEventListener("load", arm, { once: true });
    return () => window.removeEventListener("load", arm);
  }, []);

  const go = useCallback(
    (next: number) => {
      const target = (next + items.length) % items.length;
      if (target === active) return;
      setPrevious(active);
      setActive(target);
    },
    [active, items.length],
  );

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const running = !paused && !hidden && items.length > 1;
  useEffect(() => {
    if (!running || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => go(active + 1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [active, running, go]);

  const item = items[active];
  if (!item) return null;

  return (
    <section
      className="cine"
      aria-roledescription="carousel"
      aria-label={t("Four destinations of Central Vietnam", "Bốn điểm đến miền Trung", "베트남 중부의 네 여행지")}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="cine-stage">
        {items.map((it, i) => (
          <figure
            key={it.id}
            className={`cine-slide${i === active ? " is-on" : i === previous ? " is-out" : ""}${it.artHasTitle ? " has-art" : ""}${it.coverMobile ? " has-mobile" : ""}`}
            aria-hidden={i !== active}
            style={{
              ...(it.coverBlur ? { backgroundImage: `url(${it.coverBlur})` } : {}),
              // the portrait poster is drawn at its own ratio, so nothing of its painted name is cropped
              ...(it.coverMobile ? { "--mobile-ar": `${it.coverMobile.width} / ${it.coverMobile.height}` } : {}),
            } as CSSProperties}
          >
            {it.cover && (ready || i === active || i === previous) && (
              <>
                {it.coverMobile ? (
                  // art direction: portrait screens download only the portrait poster
                  <picture>
                    <source media="(max-aspect-ratio: 1/1)" srcSet={mediaSrcSet(it.coverMobile)} sizes="100vw" />
                    <GuidePhoto photo={it.cover} sizes="100vw" className="cine-img" eager={i === 0} />
                  </picture>
                ) : (
                  <>
                    <GuidePhoto photo={it.cover} sizes="100vw" className="cine-bg" decorative />
                    <GuidePhoto photo={it.cover} sizes="100vw" className="cine-img" eager={i === 0} />
                  </>
                )}
              </>
            )}
            {!it.artHasTitle && (
              <span className="cine-title" aria-hidden="true" translate="no">
                {it.name}
              </span>
            )}
          </figure>
        ))}
        <span className="cine-veil" aria-hidden="true" />
        <span className="cine-mist" aria-hidden="true" />
      </div>

      <div className="cine-copy" key={item.id} aria-live="polite">
        <p className="cine-kicker">
          <span>0{active + 1}</span> {t("A journey to remember", "Hành trình đáng nhớ", "기억에 남을 여정")}
        </p>
        <h2 className="cine-name" translate="no">{item.name}</h2>
        <p className="cine-spots">{item.spots.slice(0, 3).join(" · ")}</p>
        <p className="cine-tagline">
          {item.tagline} <small>· {item.distance}</small>
        </p>
        <div className="cine-actions">
          <Link className="cine-go" href={item.to}>
            {t(`Explore ${item.name}`, `Khám phá ${item.name}`, `${item.name} 둘러보기`)} <Icon name="arrow" />
          </Link>
          <Link className="cine-ghost" href={consult}>
            {t("Plan my trip", "Lên lịch trình", "여행 상담")}
          </Link>
        </div>
      </div>

      <div
        className="cine-tabs"
        role="tablist"
        aria-label={t("Choose a destination", "Chọn điểm đến", "여행지 선택")}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        {items.map((it, i) => (
          <button key={it.id} type="button" role="tab" aria-selected={i === active} className={i === active ? "is-on" : undefined} onClick={() => go(i)}>
            <span className="cine-thumb">{it.cover && <GuidePhoto photo={it.cover} sizes="120px" decorative />}</span>
            <span className="cine-tab-text">
              <small>0{i + 1}</small>
              <b translate="no">{it.name}</b>
            </span>
            {i === active && <i key={`${active}-${running}`} className={`cine-progress${running ? "" : " is-paused"}`} aria-hidden="true" />}
          </button>
        ))}
      </div>

      <a className="cine-scroll" href="#intro" aria-label={t("Scroll down", "Cuộn xuống", "아래로")}>
        <span />
      </a>
    </section>
  );
}
