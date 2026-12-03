import type { Locale } from "./i18n";

/**
 * One "market" per language: its own look (theme) and its own way of getting in touch.
 * Adding a country = a locale in i18n.ts + an entry here + a theme stylesheet / hero in components/site/themes.
 *
 * - heritage (EN, international): night navy & gold, lanterns over the Dragon Bridge — Vietnam as a story.
 * - royal    (VI, domestic):      the logo's royal blue & ribbon gold on warm white — lean, premium, for well-off travellers.
 * - hanji    (KO):                hanji paper, 일월오봉도 sun-moon-five-peaks, 색동 stripes, 쪽빛 indigo — feels Korean.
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
  en: { theme: "heritage", channels: ["whatsapp", "zalo"], themeColor: "#06152b" },
  vi: { theme: "royal", channels: ["zalo", "phone", "whatsapp"], themeColor: "#071436" },
  ko: { theme: "hanji", channels: ["whatsapp", "zalo"], themeColor: "#f6f1e7" },
};

export const marketFor = (locale: Locale) => markets[locale];

/**
 * Pages besides the home landing. `path` is appended to /{locale}.
 * - tours:  /tours/{id} — one short landing per tour, the page to send ad traffic to
 * - videos: full-screen vertical video feed (Reels / TikTok style) for social ads
 * - links:  link-in-bio page for Facebook / TikTok / Instagram profiles
 */
export const pages = [
  { id: "home", path: "" },
  { id: "tours", path: "/tours" },
  { id: "videos", path: "/videos" },
  { id: "links", path: "/links" },
] as const;
export type PageId = (typeof pages)[number]["id"];

export const href = (locale: Locale, page: PageId, rest = "") =>
  `/${locale}${pages.find((p) => p.id === page)!.path}${rest}`;

/** Sections of the home landing page. */
export type SectionId = "stories" | "videos" | "tours" | "itinerary" | "fleet" | "about" | "booking";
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

export const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";

export const FACEBOOK_URL = "https://www.facebook.com/share/1GsNMQJB74/";

/** Office address (shown in the footer). */
export const ADDRESS = "1081 Ngô Quyền, phường An Hải, TP. Đà Nẵng";

/** Years Mr. Lam has led the driver-guide team — the headline selling point. */
export const YEARS_EXPERIENCE = 15;
