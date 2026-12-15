"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../icons";
import { AutoTranslate } from "../auto-translate";
import type { Locale } from "@/lib/i18n";

/**
 * One horizontal row of tour cards on the home page (multi-day · day tours · best sellers).
 * Cards are rendered on the server and passed in; this only adds scroll-snap paging with ‹ › buttons.
 */
export function TourRail({
  variant,
  title,
  count,
  more,
  prev,
  next,
  locale,
  children,
}: {
  /** "best": a short row (1–2 tours) shown as wide side-by-side cards, no paging buttons. */
  variant?: "best";
  title: string;
  count: number;
  more: { href: string; label: string };
  prev: string;
  next: string;
  locale: Locale;
  children: ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (el) setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const page = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };

  return (
    <div className={`gd-trow${variant ? ` is-${variant}` : ""}`}>
      <div className="gd-trow-head">
        <h3>
          {title} <span>{count}</span>
        </h3>
        <div className="gd-trow-tools">
          <Link className="gd-link" href={more.href}>
            {more.label} <Icon name="arrow" />
          </Link>
          {!variant && (
            <>
              <button type="button" onClick={() => page(-1)} disabled={edges.start} aria-label={prev}>
                ‹
              </button>
              <button type="button" onClick={() => page(1)} disabled={edges.end} aria-label={next}>
                ›
              </button>
            </>
          )}
        </div>
      </div>
      <div className="gd-trow-track" ref={track}>
        <AutoTranslate source="en" target={locale}>{children}</AutoTranslate>
      </div>
    </div>
  );
}
