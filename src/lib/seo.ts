import type { Metadata } from "next";
import { isLocale, ogLocales, type Locale } from "./i18n";

/** Per-page metadata with hreflang alternates for every language. `path` is the part after /{locale}. */
export function pageMeta(lang: string, path: string, title: string, description: string, image?: string): Metadata {
  const locale: Locale = isLocale(lang) ? lang : "en";
  return {
    title,
    description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: { en: `/en${path}`, vi: `/vi${path}`, ko: `/ko${path}`, "x-default": `/en${path}` },
    },
    openGraph: {
      title,
      description,
      type: "website",
      locale: ogLocales[locale],
      siteName: "Da Nang Driver-Guide",
      images: [{ url: `/images/${image ?? "brand.webp"}` }],
    },
  };
}

export const asLocale = (lang: string): Locale => (isLocale(lang) ? lang : "en");
