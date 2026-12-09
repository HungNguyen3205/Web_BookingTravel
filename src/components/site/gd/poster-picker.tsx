"use client";

import { useRef, type CSSProperties, type PointerEvent } from "react";
import { translator, type Locale } from "@/lib/i18n";
import type { MediaRef } from "@/lib/media-url";
import { GuidePhoto } from "../guide/photo";

export type DestinationPoster = { slug: string; name: string; photo: MediaRef };

/**
 * /tours hero, "a journey in the air" (owner, 2026-12-09): the company's destination posters as floating postcards
 * laid out north → south (one numbered stop each), a golden flight path that threads through them with a plane
 * flying above, a warm sun, twinkling stars, a gentle 3D tilt that follows the pointer, and a boarding pass that
 * shows where you're flying. Each postcard filters the tour list; tap again to clear.
 *
 * The stage keeps a fixed 1000×920 ratio so the SVG path and the postcard slots (percentages) line up.
 */
const ORDER = ["quang-binh", "hue", "da-nang", "hoi-an"];
const SLOTS: { left: number; top: number; rot: number; z: number }[] = [
  { left: 0, top: 2, rot: -6, z: 30 },
  { left: 54, top: 9, rot: 5, z: 60 },
  { left: 5, top: 47, rot: 4, z: 45 },
  { left: 56, top: 55, rot: -5, z: 70 },
];
// in from the top left, through stop 1 → 2 → 3 → 4 (card centres), out at the bottom right
const FLIGHT =
  "M -40 40 C 60 60, 120 140, 210 175 C 420 250, 560 150, 740 245 C 900 330, 520 420, 260 600 C 120 700, 430 800, 780 690 S 1000 780, 1060 900";
const STARS = [
  [8, 92, 0],
  [47, 3, 1.2],
  [96, 40, 2.1],
  [50, 50, 0.6],
  [92, 97, 1.7],
  [2, 44, 2.6],
];

export function PosterPicker({
  locale,
  posters,
  counts,
  active,
  onPick,
}: {
  locale: Locale;
  posters: DestinationPoster[];
  counts: Record<string, number>;
  active: string;
  onPick: (slug: string) => void;
}) {
  const t = translator(locale);
  const stage = useRef<HTMLDivElement>(null);
  const rank = (slug: string) => (ORDER.indexOf(slug) + 1 || 99);
  const list = [...posters].sort((a, b) => rank(a.slug) - rank(b.slug)).slice(0, SLOTS.length);
  const chosen = list.find((p) => p.slug === active);

  // gentle 3D tilt toward the pointer (mouse / pen only)
  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    stage.current.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    stage.current.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const reset = () => {
    stage.current?.style.setProperty("--mx", "0");
    stage.current?.style.setProperty("--my", "0");
  };

  return (
    <figure className="gd-fly">
      <div className="gd-fly-scene" onPointerMove={tilt} onPointerLeave={reset}>
        <div className="gd-fly-stage" ref={stage}>
          <span className="gd-fly-sun" aria-hidden="true" />
          {STARS.map(([x, y, d], i) => (
            <span key={i} className="gd-fly-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} aria-hidden="true" />
          ))}

          <svg className="gd-fly-route" viewBox="0 0 1000 920" aria-hidden="true" focusable="false">
            <path className="gd-fly-path" d={FLIGHT} />
          </svg>

          {list.map((p, i) => {
            const on = active === p.slug;
            const n = counts[p.slug] ?? 0;
            const slot = SLOTS[i];
            return (
              <button
                key={p.slug}
                type="button"
                className={`gd-post${on ? " is-on" : ""}`}
                style={{ "--i": i, "--x": `${slot.left}%`, "--y": `${slot.top}%`, "--r": `${slot.rot}deg`, "--z": `${slot.z}px` } as CSSProperties}
                aria-pressed={on}
                aria-label={t(`Stop ${i + 1}, ${p.name}: ${n} tours`, `Điểm dừng ${i + 1}, ${p.name}: ${n} tour`, `${i + 1}번째 여행지 ${p.name}: 투어 ${n}개`)}
                onClick={() => onPick(on ? "" : p.slug)}
              >
                <span className="gd-post-tape" aria-hidden="true">
                  {t("Stop", "Điểm dừng", "STOP")} 0{i + 1}
                </span>
                <span className="gd-post-photo">
                  <GuidePhoto photo={p.photo} sizes="(max-width: 1020px) 70vw, 320px" className="gd-post-img" eager={i < 2} decorative />
                  <span className="gd-post-shine" aria-hidden="true" />
                </span>
                <span className="gd-post-foot">
                  <b>{p.name}</b>
                </span>
                <span className="gd-post-stamp" aria-hidden="true">
                  {on ? (
                    <i>✓</i>
                  ) : (
                    <>
                      <i>{n}</i>
                      <small>{t("tours", "tour", "투어")}</small>
                    </>
                  )}
                </span>
              </button>
            );
          })}

          <svg className="gd-fly-air" viewBox="0 0 1000 920" aria-hidden="true" focusable="false">
            <g className="gd-fly-plane">
              <path className="gd-fly-contrail" d="M-22 0 H-120" />
              {/* a small airliner seen from above, nose to the right (rotate="auto" turns it along the path) */}
              <path
                className="gd-fly-jet"
                d="M26 0 L9 -3.6 L-3 -22 L-9.5 -22 L-2.2 -3.6 L-16 -3.4 L-21.5 -11 L-26 -11 L-22.5 0 L-26 11 L-21.5 11 L-16 3.4 L-2.2 3.6 L-9.5 22 L-3 22 L9 3.6 Z"
              />
              <animateMotion dur="16s" repeatCount="indefinite" rotate="auto" path={FLIGHT} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".4 0 .6 1" />
            </g>
          </svg>

          <span className="gd-fly-cloud is-a" aria-hidden="true" />
          <span className="gd-fly-cloud is-b" aria-hidden="true" />
        </div>
      </div>

      <figcaption className={`gd-pass${chosen ? " is-set" : ""}`} aria-live="polite">
        <span className="gd-pass-main">
          <span className="gd-pass-col">
            <small>{t("From", "Từ", "출발")}</small>
            <b>{t("Your hotel", "Khách sạn của bạn", "내 호텔")}</b>
          </span>
          <span className="gd-pass-jet" aria-hidden="true">
            <i />✈<i />
          </span>
          <span className="gd-pass-col">
            <small>{t("To", "Đến", "도착")}</small>
            <b>{chosen ? chosen.name : t("Pick a postcard", "Chọn một tấm thiếp", "엽서를 골라요")}</b>
          </span>
        </span>
        <span className="gd-pass-stub">
          <small>{t("Boarding pass", "Thẻ lên máy bay", "탑승권")}</small>
          <b>{chosen ? t(`${counts[chosen.slug] ?? 0} tours`, `${counts[chosen.slug] ?? 0} tour`, `투어 ${counts[chosen.slug] ?? 0}개`) : t("Private class", "Hạng riêng", "프라이빗")}</b>
        </span>
      </figcaption>
    </figure>
  );
}
