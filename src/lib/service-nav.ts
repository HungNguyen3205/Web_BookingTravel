import type { IconName } from "@/components/site/icons";
import type { Locale } from "./i18n";
import { YEARS_EXPERIENCE } from "./market";

/** The service pages: slugs and menu labels only (client-safe — the header imports this). */
export const ALL_SERVICE_SLUGS = ["private-car", "airport-transfer", "driver-guide", "tickets-hotels"] as const;
export type ServiceSlug = (typeof ALL_SERVICE_SLUGS)[number];
/**
 * Hidden by the owner (2026-12-07): private car hire and airport transfers are not offered on the site for now.
 * Their pages, menu items, search entries and sitemap URLs disappear; remove a slug from this list to bring it back.
 * (The matching catalog products "private-car" and "airport" are set inactive in the database — see drizzle/0003.)
 */
export const HIDDEN_SERVICES: readonly ServiceSlug[] = ["private-car", "airport-transfer"];
/** The service pages that are shown. */
export const SERVICE_SLUGS: readonly ServiceSlug[] = ALL_SERVICE_SLUGS.filter((s) => !HIDDEN_SERVICES.includes(s));
export const isServiceSlug = (v: unknown): v is ServiceSlug => typeof v === "string" && (SERVICE_SLUGS as readonly string[]).includes(v);

type L3 = Record<Locale, string>;
const text = (en: string, vi: string, ko: string): L3 => ({ en, vi, ko });

export const serviceNav: Record<ServiceSlug, { icon: IconName; name: L3; short: L3 }> = {
  "private-car": { icon: "car", name: text("Private car hire", "Thuê xe riêng", "전용 차량 대절"), short: text("4 · 7 · 16 seats with driver", "Xe 4 · 7 · 16 chỗ kèm tài xế", "4·7·16인승, 기사 포함") },
  "airport-transfer": { icon: "plane", name: text("Airport transfers", "Đưa đón sân bay", "공항 픽업·샌딩"), short: text("Meet & greet, any flight time", "Đón tận sảnh, mọi giờ bay", "모든 항공편 시간 대응") },
  "driver-guide": {
    icon: "compass",
    name: text("Driver-guide", "Tài xế kiêm hướng dẫn viên", "드라이버 가이드"),
    short: text(`English-speaking, ${YEARS_EXPERIENCE}+ years local`, `Giao tiếp tiếng Anh, ${YEARS_EXPERIENCE}+ năm kinh nghiệm`, `영어 소통, ${YEARS_EXPERIENCE}년+ 현지 경력`),
  },
  "tickets-hotels": { icon: "ticket", name: text("Tickets & hotels", "Vé tham quan & khách sạn", "티켓 · 호텔 예약"), short: text("Booked for you on request", "Hỗ trợ đặt khi quý khách cần", "원하시면 예약을 도와드려요") },
};
