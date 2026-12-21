"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const STAR = "M12 2.5l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.7l7.1-.6Z";

type Labels = {
  group: string;
  hint: string;
  release: string;
  thanks: string;
  /** 5 words, worst → best */
  words: string[];
  /** "1 star" … "5 stars" */
  stars: string[];
};

/**
 * Star bar that shows the live Google score at rest (partly filled stars) and becomes a picker on touch:
 * press and drag across it, let go to open the Google review page. Mouse hover previews, keyboard uses the arrows.
 */
export function GoogleReviewStars({ url, rating, labels }: { url: string; rating: number; labels: Labels }) {
  const bar = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  // after a review is sent, show the thanks for a moment, then fall back to the Google score
  useEffect(() => {
    if (done === null) return;
    const timer = window.setTimeout(() => setDone(null), 6000);
    return () => window.clearTimeout(timer);
  }, [done]);

  const shown = pick ?? done ?? rating;
  const active = pick !== null || done !== null;

  function starAt(clientX: number) {
    const rect = bar.current!.getBoundingClientRect();
    return Math.min(5, Math.max(1, Math.ceil(((clientX - rect.left) / rect.width) * 5)));
  }

  function submit(n: number) {
    window.open(url, "_blank", "noopener");
    setDragging(false);
    setPick(null);
    setDone(n);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    setDone(null);
    setPick(starAt(event.clientX));
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragging || event.pointerType === "mouse") setPick(starAt(event.clientX));
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (dragging) submit(starAt(event.clientX));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const base = pick ?? Math.round(rating);
    if (event.key === "ArrowRight" || event.key === "ArrowUp") setPick(Math.min(5, base + 1));
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") setPick(Math.max(1, base - 1));
    else if (event.key === "Home") setPick(1);
    else if (event.key === "End") setPick(5);
    else if (event.key === "Enter" || event.key === " ") submit(base);
    else if (event.key === "Escape") setPick(null);
    else return;
    event.preventDefault();
  }

  const status =
    pick !== null
      ? `${labels.words[pick - 1]} · ${labels.stars[pick - 1]}${dragging ? ` — ${labels.release}` : ""}`
      : done !== null
        ? labels.thanks
        : labels.hint;

  return (
    <>
      <div
        ref={bar}
        className={`g-review-stars${active ? " is-picking" : ""}${dragging ? " is-dragging" : ""}`}
        role="slider"
        tabIndex={0}
        aria-label={labels.group}
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={pick ?? Math.round(rating)}
        aria-valuetext={pick !== null ? `${labels.stars[pick - 1]} — ${labels.words[pick - 1]}` : `${rating.toFixed(1)} / 5`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          setDragging(false);
          setPick(null);
        }}
        onPointerLeave={() => {
          if (!dragging) setPick(null);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setPick(null)}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.min(1, Math.max(0, shown - i));
          return (
            <span key={i} className={`g-star${fill === 1 && active ? " is-on" : ""}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="g-star-base">
                <path d={STAR} />
              </svg>
              <span className="g-star-fill" style={{ width: `${fill * 100}%` }}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={STAR} />
                </svg>
              </span>
            </span>
          );
        })}
        {pick !== null ? (
          <span className="g-review-bubble" style={{ left: `${(pick - 0.5) * 20}%` }} aria-hidden="true">
            {pick}
          </span>
        ) : null}
      </div>
      <p className="g-review-note" aria-live="polite">
        {status}
      </p>
    </>
  );
}
