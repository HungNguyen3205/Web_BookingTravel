export const locales = ["en", "vi", "ko"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "lang";

/** Public brand name shown on the website. */
export const BRAND = "Da Nang Private Driver-Guide";

export const localeNames: Record<Locale, string> = { en: "English", vi: "Tiếng Việt", ko: "한국어" };
export const ogLocales: Record<Locale, string> = { en: "en_US", vi: "vi_VN", ko: "ko_KR" };

export const isLocale = (value: string | undefined): value is Locale =>
  !!value && (locales as readonly string[]).includes(value);

/** Best match for an Accept-Language header. */
export function localeFromHeader(header: string | null | undefined): Locale {
  const h = header?.toLowerCase() ?? "";
  if (h.startsWith("vi")) return "vi";
  if (h.startsWith("ko")) return "ko";
  return defaultLocale;
}

/** Inline strings: t("Book now", "Đặt ngay", "지금 예약"). Korean falls back to English when omitted. */
export type T = (en: string, vi: string, ko?: string) => string;
export const translator =
  (locale: Locale): T =>
  (en, vi, ko) =>
    locale === "vi" ? vi : locale === "ko" ? (ko ?? en) : en;

/** Pick the column for the locale when present, else fall back to English. */
export const pick = (
  locale: Locale,
  en: string | null | undefined,
  vi: string | null | undefined,
  ko?: string | null,
) => (locale === "vi" ? vi || en : locale === "ko" ? ko || en : en) ?? "";
