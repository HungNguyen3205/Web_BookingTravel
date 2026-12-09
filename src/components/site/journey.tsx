"use client";

import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import type { DayView } from "@/lib/views";
import { cssVars } from "./hero-art";

const pad = (n: number) => String(n).padStart(2, "0");
const src = (d: DayView) => imgPath(d.image);

/** Signature tour: clickable day stops plus a detail panel that auto-advances while visible. */
export function Journey({ locale, days, unit = "day" }: { locale: Locale; days: DayView[]; unit?: "day" | "stop" }) {
  const t = translator(locale);
  const [day, setDay] = useState(0);
  const [auto, setAuto] = useState(true);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!auto || days.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const r = panel.current?.getBoundingClientRect();
      if (r && r.top < window.innerHeight && r.bottom > 0) setDay((d) => (d + 1) % days.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [auto, days.length]);

  if (!days.length) return null;
  const activeDay = Math.min(day, days.length - 1);
  const current = days[activeDay];
  const choose = (i: number) => {
    setAuto(false);
    setDay(i);
  };

  return (
    <>
      <div className="path reveal" style={cssVars({ "--day-count": days.length })}>
        <svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 30 C120 0 200 60 300 30 S500 0 600 30 S800 60 1000 30" />
        </svg>
        {days.map((d, i) => (
          <button
            key={d.dayNumber}
            type="button"
            className={`stop${i === activeDay ? " active" : ""}`}
            aria-pressed={i === activeDay}
            aria-controls={panelId}
            onClick={() => choose(i)}
          >
            <span className="medal">
              <Image src={src(d)} alt="" width={120} height={120} sizes="120px" />
            </span>
            <small>{pad(d.dayNumber)}</small>
            <b>{d.title}</b>
          </button>
        ))}
      </div>
      <div className="day-panel reveal" id={panelId} ref={panel} aria-live="polite">
        {/* keyed so the entrance animation replays on every change */}
        <div className="day-swap" key={day}>
          <div className="day-img">
            <Image src={src(current)} alt={current.title} width={420} height={420} sizes="(max-width: 900px) 260px, 380px" />
          </div>
          <div className="day-copy">
            <p className="day-num">
              {unit === "day" ? t("Day", "Ngày", "일차") : t("Experience", "Điểm dừng", "코스")} <em>{pad(current.dayNumber)}</em>
              <span>/ {pad(days.length)}</span>
            </p>
            <h3>{current.title}</h3>
            <p>{current.details}</p>
            <div className="day-bar">
              <i style={cssVars({ "--p": (activeDay + 1) / days.length })} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
