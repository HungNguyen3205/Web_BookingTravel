import type { Locale } from "./i18n";

/** Listing categories on /tours — derived from the catalog, never stored. Client-safe (no data imports). */
export const TOUR_CATEGORIES = ["multi", "day", "transfer"] as const;
export type TourCategory = (typeof TOUR_CATEGORIES)[number];
/** Categories offered in menus and filters. "transfer" is hidden with the private-car / airport services (owner, 2026-12-07). */
export const VISIBLE_TOUR_CATEGORIES: readonly TourCategory[] = ["multi", "day"];

/**
 * Duration filter on /tours and in the header menu: "day" (same-day tours), "multi" (all multi-day), "best" (tours starred
 * Best selling in the admin), "join" (tours also sold as a join-in daily tour, "tour ghép") or a day count ("2" … "6").
 * Lives in the URL as ?cat=day|multi|best|join or ?days=N.
 */
export type DurationFilter = "all" | "day" | "multi" | "best" | "join" | `${number}`;
export const CAT_FILTERS = ["day", "multi", "best", "join"] as const;
export const parseDuration = (cat: unknown, days: unknown): DurationFilter => {
  if (typeof days === "string" && /^[2-9]$/.test(days)) return days as `${number}`;
  if ((CAT_FILTERS as readonly unknown[]).includes(cat)) return cat as (typeof CAT_FILTERS)[number];
  return "all";
};
/** "2N1Đ" / "2D1N" / "1박 2일" */
export const nightsLabel = (days: number): Record<Locale, string> => ({
  en: `${days}D${days - 1}N`,
  vi: `${days}N${days - 1}Đ`,
  ko: `${days - 1}박 ${days}일`,
});

export const isTourCategory = (v: unknown): v is TourCategory =>
  typeof v === "string" && (TOUR_CATEGORIES as readonly string[]).includes(v);

export const categoryLabels: Record<TourCategory, Record<Locale, string>> = {
  multi: { en: "Multi-day journeys", vi: "Hành trình nhiều ngày", ko: "다일 여행" },
  day: { en: "Day tours", vi: "Tour trong ngày", ko: "데이 투어" },
  transfer: { en: "Private car & transfers", vi: "Xe riêng & đưa đón", ko: "전용 차량 & 픽업" },
};

/**
 * Public pages never show a figure: every price reads "Contact us" (owner's decision, 2026-12-07 — quotes depend on
 * group size, car and season). Stored prices stay for the admin and bookings.
 */
/** The join-in daily tours ("tour ghép") as a listing: chip, menu item, home row. */
export const joinLabel: Record<Locale, string> = { en: "Join-in daily tours", vi: "Tour ghép", ko: "조인 투어" };

export const contactPrice: Record<Locale, string> = { en: "Contact us", vi: "Liên hệ", ko: "문의" };

export const formatPrice =(price: number | null) => (price != null ? `${price.toLocaleString("vi-VN")}₫` : null);
