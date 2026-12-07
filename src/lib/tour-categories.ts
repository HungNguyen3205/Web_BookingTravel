import type { Locale } from "./i18n";

/** Listing categories on /tours — derived from the catalog, never stored. Client-safe (no data imports). */
export const TOUR_CATEGORIES = ["multi", "day", "transfer"] as const;
export type TourCategory = (typeof TOUR_CATEGORIES)[number];

export const isTourCategory = (v: unknown): v is TourCategory =>
  typeof v === "string" && (TOUR_CATEGORIES as readonly string[]).includes(v);

export const categoryLabels: Record<TourCategory, Record<Locale, string>> = {
  multi: { en: "Multi-day journeys", vi: "Hành trình nhiều ngày", ko: "다일 여행" },
  day: { en: "Day tours", vi: "Tour trong ngày", ko: "데이 투어" },
  transfer: { en: "Private car & transfers", vi: "Xe riêng & đưa đón", ko: "전용 차량 & 픽업" },
};

export const formatPrice = (price: number | null) => (price != null ? `${price.toLocaleString("vi-VN")}₫` : null);
