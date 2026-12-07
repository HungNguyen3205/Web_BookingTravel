"use client";

import Link from "next/link";
import { useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import type { TourCardData } from "@/lib/tour-catalog";
import { categoryLabels, TOUR_CATEGORIES, type TourCategory } from "@/lib/tour-categories";
import { GdTourCard } from "./tour-card";

type Cat = TourCategory | "all";

/** /tours: category chips + destination select. Filters live in the URL so a filtered list can be shared. */
export function TourExplorer({
  locale,
  tours,
  destinations,
  initialCat,
  initialDest,
}: {
  locale: Locale;
  tours: TourCardData[];
  destinations: { slug: string; name: string }[];
  initialCat: Cat;
  initialDest: string;
}) {
  const t = translator(locale);
  const [cat, setCat] = useState<Cat>(initialCat);
  const [dest, setDest] = useState(initialDest);

  const sync = (nextCat: Cat, nextDest: string) => {
    const params = new URLSearchParams();
    if (nextCat !== "all") params.set("cat", nextCat);
    if (nextDest) params.set("dest", nextDest);
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };
  const chooseCat = (c: Cat) => {
    setCat(c);
    sync(c, dest);
  };
  const chooseDest = (d: string) => {
    setDest(d);
    sync(cat, d);
  };

  const byDest = dest ? tours.filter((tour) => tour.places.includes(dest)) : tours;
  const shown = cat === "all" ? byDest : byDest.filter((tour) => tour.category === cat);
  const count = (c: Cat) => (c === "all" ? byDest.length : byDest.filter((tour) => tour.category === c).length);
  const options: [Cat, string][] = [["all", t("All", "Tất cả", "전체")], ...TOUR_CATEGORIES.map((c) => [c, categoryLabels[c][locale]] as [Cat, string])];

  return (
    <>
      <div className="gd-filters">
        <div className="gd-wrap">
          <div className="gd-chips" role="group" aria-label={t("Category", "Danh mục", "카테고리")}>
            {options.map(([id, label]) => (
              <button key={id} type="button" className="gd-chip" aria-pressed={cat === id} onClick={() => chooseCat(id)}>
                {label}
                <span>{count(id)}</span>
              </button>
            ))}
          </div>
          <label className="gd-filter-dest">
            {t("Destination", "Điểm đến", "여행지")}
            <select value={dest} onChange={(e) => chooseDest(e.target.value)}>
              <option value="">{t("Anywhere", "Tất cả điểm đến", "전체")}</option>
              {destinations.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <section className="gd-sec is-tight" aria-live="polite">
        <div className="gd-wrap">
          <p className="gd-results">
            {t(`${shown.length} private journeys`, `${shown.length} hành trình riêng`, `프라이빗 여행 ${shown.length}개`)}
          </p>
          {shown.length > 0 ? (
            <div className="gd-cards">
              {shown.map((tour, i) => (
                <GdTourCard key={tour.id} locale={locale} tour={tour} priority={i < 3} />
              ))}
            </div>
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
