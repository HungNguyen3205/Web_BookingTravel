"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BRAND, translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { videos, type Video } from "@/lib/videos";
import { WhatsAppIcon } from "./icons";

type L3 = { en: string; vi: string; ko: string };

const Speaker = ({ muted }: { muted: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
    <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" strokeLinejoin="round" />
    {muted ? <path d="m15.5 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}
  </svg>
);
const ShareIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
    <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 13v6h14v-6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const PlayIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />
  </svg>
);

/**
 * Full-screen vertical feed (Reels / TikTok style) — the page to link from social ads.
 * Swipe or scroll for the next video; the one on screen plays, the rest pause.
 * `?v=<id>` opens a given video first.
 */
export function ReelsFeed({ locale, whatsapp, start }: { locale: Locale; whatsapp: string; start?: string }) {
  const t = translator(locale);
  const label = (o: L3) => t(o.en, o.vi, o.ko);
  const feed = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(true);
  const [broken, setBroken] = useState<string[]>([]);
  const list = videos.filter((v) => v.src && !broken.includes(v.id));

  // jump to ?v=<id> once
  useEffect(() => {
    if (!start) return;
    feed.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(start)}"]`)?.scrollIntoView();
  }, [start]);

  return (
    <div className="reels">
      <div className="reels-top">
        <Link href={href(locale, "home")} className="reels-brand">
          Da Nang <span>Driver-Guide</span>
        </Link>
        <button type="button" className="reels-sound" onClick={() => setMuted((m) => !m)} aria-pressed={!muted}>
          <Speaker muted={muted} />
          <span>{muted ? t("Tap for sound", "Bật tiếng", "소리 켜기") : t("Sound on", "Đang bật tiếng", "소리 켜짐")}</span>
        </button>
      </div>
      <div className="reels-feed" ref={feed}>
        {list.map((v, i) => (
          <Reel
            key={v.id}
            video={v}
            index={i}
            total={list.length}
            muted={muted}
            onUnmute={() => setMuted(false)}
            onBroken={() => setBroken((b) => [...b, v.id])}
            locale={locale}
            label={label}
            whatsapp={whatsapp}
          />
        ))}
        <section className="reel reel-end">
          <div className="reel-end-box">
            <p className="eyebrow light">{BRAND}</p>
            <h2>{t("Ready for your own story?", "Sẵn sàng cho chuyến đi của bạn?", "이제 당신의 이야기를 만들 차례예요")}</h2>
            <p>{t("Private car & driver-guide · No deposit · Pay on the last day", "Xe riêng & tài xế kiêm HDV · Không cọc · Trả tiền ngày cuối", "전용 차량 & 드라이버 가이드 · 선금 없음 · 마지막 날 결제")}</p>
            <a className="button glow" href={whatsapp} target="_blank" rel="noopener">
              WhatsApp · {t("Get a quote", "Nhận báo giá", "견적 받기")}
            </a>
            <Link className="ghost" href={`${href(locale, "home")}#booking`}>
              {t("Book on the website", "Đặt trên website", "웹사이트에서 예약")}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function Reel({
  video: v,
  index,
  total,
  muted,
  onUnmute,
  onBroken,
  locale,
  label,
  whatsapp,
}: {
  video: Video;
  index: number;
  total: number;
  muted: boolean;
  onUnmute: () => void;
  onBroken: () => void;
  locale: Locale;
  label: (o: L3) => string;
  whatsapp: string;
}) {
  const t = translator(locale);
  const box = useRef<HTMLElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  // play while this reel fills most of the screen
  useEffect(() => {
    const el = ref.current;
    const target = box.current;
    if (!el || !target) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.6) el.play().catch(() => {});
        else {
          el.pause();
          el.currentTime = 0;
        }
      },
      { threshold: [0, 0.6] },
    );
    io.observe(target);
    return () => io.disconnect();
  }, []);

  const tap = () => {
    const el = ref.current;
    if (!el) return;
    if (muted) return onUnmute(); // first tap: sound on, keep playing
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const share = async () => {
    const url = `${location.origin}${location.pathname}?v=${v.id}`;
    const title = label(v.title);
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* share sheet closed */
    }
  };

  return (
    <section className="reel" ref={box} data-id={v.id}>
      <video
        ref={ref}
        src={v.src}
        poster={v.poster}
        muted={muted}
        loop
        playsInline
        preload={index < 2 ? "auto" : "metadata"}
        onClick={tap}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onError={onBroken}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
      />
      <div className="reel-shade" />
      {paused && !muted && (
        <span className="reel-paused" aria-hidden="true">
          <PlayIcon />
        </span>
      )}

      <div className="reel-rail">
        <a href={whatsapp} target="_blank" rel="noopener" className="rail-btn wa" aria-label="WhatsApp">
          <WhatsAppIcon />
          <small>{t("Chat", "Nhắn tin", "문의")}</small>
        </a>
        <button type="button" className="rail-btn" onClick={share} aria-label={t("Share", "Chia sẻ", "공유")}>
          <ShareIcon />
          <small>{copied ? t("Copied", "Đã chép", "복사됨") : t("Share", "Chia sẻ", "공유")}</small>
        </button>
      </div>

      <div className="reel-info">
        <span className="reel-count">
          {index + 1} / {total} · {label(v.place)}
        </span>
        <h2>{label(v.title)}</h2>
        <Link className="button small" href={href(locale, "tours", `/${v.book}`)}>
          {t("See this trip", "Xem chuyến đi này", "이 투어 보기")} →
        </Link>
      </div>
      <span className="reel-bar">
        <i style={{ transform: `scaleX(${progress})` }} />
      </span>
    </section>
  );
}
