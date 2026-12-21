"use client";

import { imgPath } from "@/lib/media-url";
import Link from "next/link";
import Image from "next/image";
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { matches } from "@/lib/search";
import type { TourCardData } from "@/lib/tour-catalog";
import { CAT_FILTERS, categoryLabels, nightsLabel, type DurationFilter } from "@/lib/tour-categories";
import { PosterPicker, type DestinationPoster } from "./poster-picker";
import { RouteMap } from "./route-map";
import { GdTourCard } from "./tour-card";
import { AutoTranslate } from "../auto-translate";
import { Icon } from "../icons";


/**
 * /tours: a sky hero with the destination posters (each filters the list; the illustrated route map is the fallback when
 * no poster is stored), duration chips (day tours, multi-day,
 * then each length 2D1N … 6D5N) + destination select, then the cards. Filters live in the URL so a filtered list can be shared.
 */
export function TourExplorer({
  locale,
  tours,
  destinations,
  posters = [],
  initialDuration,
  initialDest,
  initialQuery = "",
  intro,
}: {
  locale: Locale;
  tours: TourCardData[];
  destinations: { slug: string; name: string; image: string | null }[];
  posters?: DestinationPoster[];
  initialDuration: DurationFilter;
  initialDest: string;
  initialQuery?: string;
  intro: ReactNode;
}) {
  const list = useRef<HTMLElement>(null);
  const t = translator(locale);
  const [dur, setDur] = useState<DurationFilter>(initialDuration);
  const [dest, setDest] = useState(initialDest);
  const [query, setQuery] = useState(initialQuery);

  const sync = (nextDur: DurationFilter, nextDest: string, nextQuery = query) => {
    const params = new URLSearchParams();
    if (nextQuery) params.set("q", nextQuery);
    if ((CAT_FILTERS as readonly string[]).includes(nextDur)) params.set("cat", nextDur);
    else if (nextDur !== "all") params.set("days", nextDur);
    if (nextDest) params.set("dest", nextDest);
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };
  const chooseDur = (d: DurationFilter) => {
    setDur(d);
    sync(d, dest);
  };
  const chooseDest = (d: string) => {
    setDest(d);
    sync(dur, d);
  };

  const pickFromMap = (d: string) => {
    chooseDest(d);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  const names = Object.fromEntries(destinations.map((d) => [d.slug, d.name]));
  const perPlace = Object.fromEntries(destinations.map((d) => [d.slug, tours.filter((tour) => tour.places.includes(d.slug)).length]));

  const clearQuery = () => {
    setQuery("");
    sync(dur, dest, "");
  };
  // ?q= from the hero search: every word must appear in the name, description, duration or places (accents ignored)
  const byQuery = query ? tours.filter((tour) => matches([tour.name, tour.description, tour.duration, ...tour.placeNames, ...tour.places.map((p) => p.replace(/-/g, " "))].join(" "), query)) : tours;
  const byDest = dest ? byQuery.filter((tour) => tour.places.includes(dest)) : byQuery;
  const fits = (tour: TourCardData, d: DurationFilter) =>
    d === "all"
      ? tour.category !== "transfer"
      : d === "best"
        ? tour.featured && tour.category !== "transfer"
        : d === "join"
          ? tour.joinTour
          : d === "day" || d === "multi"
            ? tour.category === d
            : tour.days === Number(d);
  const shown = byDest.filter((tour) => fits(tour, dur));
  const count = (d: DurationFilter) => byDest.filter((tour) => fits(tour, d)).length;
  // one chip per length that exists in the catalog (2D1N … 6D5N), so a chip never leads to an empty list
  const lengths = [...new Set(tours.map((tour) => tour.days).filter((d): d is number => d != null && d > 1))].sort((a, b) => a - b);
  const options: [DurationFilter, string][] = [
    ["all", t("All", "Tất cả", "전체")],
    ["best", t("Best selling", "Bán chạy", "베스트셀러")],
    ["day", categoryLabels.day[locale]],
    ["multi", t("Multi-day", "Nhiều ngày", "다일")],
    ...lengths.map((d) => [String(d) as DurationFilter, nightsLabel(d)[locale]] as [DurationFilter, string]),
  ];

  return (
    <>
      <section className="gd-thero">
        <div className="gd-thero-sky" aria-hidden="true">
          <i className="gd-cloud is-a" />
          <i className="gd-cloud is-b" />
          <i className="gd-cloud is-c" />
        </div>
        <div className="gd-wrap gd-thero-grid">
          <div className="gd-thero-copy">{intro}</div>
          {posters.length > 0 ? (
            <PosterPicker locale={locale} posters={posters} counts={perPlace} active={dest} onPick={pickFromMap} />
          ) : (
            <RouteMap locale={locale} names={names} counts={perPlace} active={dest} onPick={pickFromMap} />
          )}
        </div>
      </section>

      <div className="gd-filters">
        <div className="gd-wrap">
          <FilterDock options={options} value={dur} count={count} onChange={chooseDur} label={t("Tour length", "Thời lượng tour", "투어 기간")} />
          <DestPicker locale={locale} value={dest} options={destinations} counts={perPlace} total={tours.length} onChange={chooseDest} />
        </div>
      </div>

      <section ref={list} className="gd-sec is-tight gd-tour-list" aria-live="polite">
        <div className="gd-wrap">
          <p className="gd-results">
            {t(`${shown.length} private journeys`, `${shown.length} hành trình riêng`, `프라이빗 여행 ${shown.length}개`)}
            {query && (
              <button type="button" className="gd-qchip" onClick={clearQuery} aria-label={t(`Clear search “${query}”`, `Bỏ tìm kiếm “${query}”`, `“${query}” 검색 해제`)}>
                {t("Search", "Tìm", "검색")}: <b>“{query}”</b> <span aria-hidden="true">×</span>
              </button>
            )}
          </p>
          {shown.length > 0 ? (
            <AutoTranslate source="en" target={locale}>
            <div className={`gd-cards gd-tour-grid${dur === "all" && !dest && !query && shown.length > 3 ? " has-spotlight" : ""}`}>
              {shown.map((tour, i) => (
                <GdTourCard key={tour.id} locale={locale} tour={tour} priority={i < 3} />
              ))}
            </div>
            </AutoTranslate>
          ) : (
            <div className="gd-empty">
              <p>
                {t(
                  "No ready-made tour matches yet — we can design one around you.",
                  "Chưa có tour dựng sẵn phù hợp — chúng tôi sẽ thiết kế riêng cho quý khách.",
                  "조건에 맞는 투어가 아직 없어요. 맞춤 일정으로 만들어 드릴게요.",
                )}
              </p>
              <Link className="gd-btn" href={href(locale, "consult")}>
                {t("Design my trip", "Thiết kế hành trình riêng", "맞춤 일정 만들기")}
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

/** Destination filter: a styled listbox (photo, name, tour count) instead of the browser's plain select list. */
function DestPicker({
  locale,
  value,
  options,
  counts,
  total,
  onChange,
}: {
  locale: Locale;
  value: string;
  options: { slug: string; name: string; image: string | null }[];
  counts: Record<string, number>;
  total: number;
  onChange: (slug: string) => void;
}) {
  const t = translator(locale);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const all = [{ slug: "", name: t("Anywhere", "Tất cả điểm đến", "전체"), image: null }, ...options];
  const current = all.find((o) => o.slug === value) ?? all[0];
  const label = t("Destination", "Điểm đến", "여행지");

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const show = () => {
    setHi(Math.max(0, all.findIndex((o) => o.slug === value)));
    setOpen(true);
  };
  const pick = (slug: string) => {
    onChange(slug);
    setOpen(false);
    button.current?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") return open && (e.preventDefault(), setOpen(false));
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      setHi((h) => (h + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length);
    } else if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      pick(all[hi].slug);
    } else if (e.key === "Home" && open) setHi(0);
    else if (e.key === "End" && open) setHi(all.length - 1);
  };

  return (
    <div className={`gd-dest${open ? " is-open" : ""}`} ref={root}>
      <span className="gd-dest-label" id={`${id}-l`}>
        {label}
      </span>
      <button
        ref={button}
        type="button"
        className="gd-dest-btn"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-l ${id}-v`}
        aria-activedescendant={open ? `${id}-${hi}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        onBlur={(e) => !root.current?.contains(e.relatedTarget as Node) && setOpen(false)}
      >
        <span className="gd-dest-pin" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
        </span>
        <span id={`${id}-v`}>{current.name}</span>
        <svg className="gd-dest-chev" viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
      </button>
      {open && (
        <ul className="gd-dest-list" role="listbox" id={`${id}-list`} aria-labelledby={`${id}-l`} tabIndex={-1}>
          {all.map((o, i) => {
            const n = o.slug ? (counts[o.slug] ?? 0) : total;
            return (
              <li
                key={o.slug || "all"}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.slug === value}
                className={i === hi ? "is-hi" : undefined}
                onPointerEnter={() => setHi(i)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => pick(o.slug)}
              >
                <span className="gd-dest-thumb" aria-hidden="true">
                  {o.image ? <Image src={imgPath(o.image)} alt="" width={44} height={44} /> : <i>✦</i>}
                </span>
                <span className="gd-dest-name">{o.name}</span>
                <small>{t(`${n} tours`, `${n} tour`, `${n}개`)}</small>
                {o.slug === value && (
                  <svg className="gd-dest-check" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * The filter "dock": All · ★ Best selling | ☀ Day tours · ☾ Multi-day | 2D1N … with one moon dot per night.
 * A gold pill glides to the chosen filter.
 */
function FilterDock({
  options,
  value,
  count,
  onChange,
  label,
}: {
  options: [DurationFilter, string][];
  value: DurationFilter;
  count: (d: DurationFilter) => number;
  onChange: (d: DurationFilter) => void;
  label: string;
}) {
  const dock = useRef<HTMLDivElement>(null);
  const [glow, setGlow] = useState<CSSProperties>({ opacity: 0 });

  useLayoutEffect(() => {
    const place = () => {
      const btn = dock.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!btn) return setGlow({ opacity: 0 });
      setGlow({ opacity: 1, width: btn.offsetWidth, height: btn.offsetHeight, transform: `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)` });
      // keep the chosen chip visible inside the dock (mobile) without scrolling the page
      const el = dock.current!;
      if (btn.offsetLeft < el.scrollLeft) el.scrollLeft = btn.offsetLeft - 8;
      else if (btn.offsetLeft + btn.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollLeft = btn.offsetLeft + btn.offsetWidth - el.clientWidth + 8;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [value]);

  const firstLength = options.find(([id]) => /^\d+$/.test(id))?.[0];
  const glyph = (id: DurationFilter) =>
    id === "all" ? "✦" : id === "best" ? "★" : id === "day" ? <Icon name="sun" /> : id === "multi" ? "☾" : null;

  return (
    <div className="gd-dock" role="group" aria-label={label} ref={dock}>
      <span className="gd-dock-glow" style={glow} aria-hidden="true" />
      {options.map(([id, text]) => {
        const nights = /^\d+$/.test(id) ? Number(id) - 1 : 0;
        const g = glyph(id);
        return (
          <Fragment key={id}>
            {(id === "day" || id === firstLength) && <i className="gd-dock-sep" aria-hidden="true" />}
            <button type="button" className={`gd-dock-btn is-${/^\d+$/.test(id) ? "len" : id}`} aria-pressed={value === id} onClick={() => onChange(id)}>
              {g && (
                <span className="gd-dock-ico" aria-hidden="true">
                  {g}
                </span>
              )}
              <span>{text}</span>
              {nights > 0 && (
                <span className="gd-dock-moons" aria-hidden="true">
                  {Array.from({ length: nights }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
              )}
              <span className="gd-dock-n">{count(id)}</span>
            </button>
          </Fragment>
        );
      })}
    </div>
  );
}
