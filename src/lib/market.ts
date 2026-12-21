import type { Locale } from "./i18n";
import { resolveSiteOrigin } from "./site-url";

/**
 * One "market" per language: a shared bright identity and its preferred contact channels.
 * Adding a country = a locale in i18n.ts + an entry here + a theme stylesheet / hero in components/site/themes.
 *
 * Royal is the current light navy/champagne theme in every locale. Heritage and hanji
 * remain available as legacy variants; language never changes the booking workflow.
 */
export type Theme = "heritage" | "royal" | "hanji";
export type Channel = "whatsapp" | "zalo" | "phone";

export type Market = {
  theme: Theme;
  /** html theme-color for the browser bar. */
  themeColor: string;
  /** Contact buttons in priority order (first = primary). */
  channels: Channel[];
};

export const markets: Record<Locale, Market> = {
  en: { theme: "royal", channels: ["whatsapp", "zalo"], themeColor: "#faf9f5" },
  vi: { theme: "royal", channels: ["zalo", "phone", "whatsapp"], themeColor: "#faf9f5" },
  ko: { theme: "royal", channels: ["whatsapp", "zalo"], themeColor: "#faf9f5" },
};

export const marketFor = (locale: Locale) => markets[locale];

/**
 * Pages besides the home landing. `path` is appended to /{locale}.
 * - tours:  /tours — the catalog with category filters; /tours/{id} — one landing per tour (ad traffic)
 * - joinTours: /join-tours — the join-in daily tours ("tour ghép") on their own page (owner, 2026-12-21)
 * - destinations: the four destination guides; /destinations/{id} — scroll story of one destination
 * - consult: free guided consultation (5 steps), the end of every "get a quote" path
 * - services: the four services (private car, airport, driver-guide, tickets & hotels); /services/{slug} for each
 * - videos: full-screen vertical video feed (Reels / TikTok style) for social ads
 * - links:  link-in-bio page for Facebook / TikTok / Instagram profiles
 */
export const pages = [
  { id: "home", path: "" },
  { id: "tours", path: "/tours" },
  { id: "joinTours", path: "/join-tours" },
  { id: "destinations", path: "/destinations" },
  { id: "consult", path: "/consult" },
  { id: "services", path: "/services" },
  { id: "about", path: "/about" },
  { id: "team", path: "/team" },
  { id: "gallery", path: "/gallery" },
  { id: "blog", path: "/blog" },
  { id: "videos", path: "/videos" },
  { id: "links", path: "/links" },
] as const;
export type PageId = (typeof pages)[number]["id"];

export const href = (locale: Locale, page: PageId, rest = "") =>
  `/${locale}${pages.find((p) => p.id === page)!.path}${rest}`;

/** Sections of the home landing page. */
export type SectionId = "stories" | "videos" | "tours" | "best-selling" | "itinerary" | "fleet" | "about" | "booking" | "services";
export const section = (locale: Locale, id: SectionId) => `/${locale}#${id}`;

/** Contact links from the site settings. */
export function contactLinks(settings: { phone: string; whatsapp: string; zalo: string | null }) {
  const digits = (s: string) => s.replace(/\D/g, "");
  return {
    whatsapp: `https://wa.me/${digits(settings.whatsapp)}`,
    zalo: `https://zalo.me/${digits(settings.zalo ?? settings.phone)}`,
    phone: `tel:+${digits(settings.phone)}`,
  } satisfies Record<Channel, string>;
}

// A missing deployment variable must never publish localhost in the sitemap or metadata.
export const siteUrl = resolveSiteOrigin(process.env.SITE_URL, process.env.NODE_ENV === "production");

export const FACEBOOK_URL = "https://www.facebook.com/share/1GsNMQJB74/";

/** Google Business profile: "write a review" link and the office on Google Maps. */
export const GOOGLE_REVIEW_URL = "https://g.page/r/CUAlQ567tDDEECE/review";
export const GOOGLE_MAPS_URL = "https://maps.app.goo.gl/LYJh1JcXna1dV7pMA";

/** Office address (shown in the footer). */
export const ADDRESS = "1081 Ngô Quyền, phường An Hải, TP. Đà Nẵng";

/** Years Mr. Lam has led the driver-guide team — the headline selling point. */
export const YEARS_EXPERIENCE = 15;

/** Team email (shown on the team page). */
export const EMAIL = "dnprivatedriverguide@gmail.com";
