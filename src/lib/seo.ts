import { imgPath } from "@/lib/media-url";
import type { Metadata } from "next";
import { BRAND, isLocale, ogLocales, type Locale } from "./i18n";
import { ADDRESS, FACEBOOK_URL, siteUrl } from "./market";

/** Per-page metadata with hreflang alternates for every language. `path` is the part after /{locale}; `image` is under /images/ unless it starts with "/". */
export function pageMeta(lang: string, path: string, title: string, description: string, image?: string): Metadata {
  const locale: Locale = isLocale(lang) ? lang : "en";
  // pages without their own photo share the Golden Bridge "Đà Nẵng" card (1200×630)
  const shareImage = image ? { url: imgPath(image), alt: title } : { url: "/images/og-da-nang.jpg", width: 1200, height: 630, alt: title };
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
      siteName: BRAND,
      images: [shareImage],
    },
    twitter: { card: "summary_large_image", title, description, images: [shareImage.url] },
  };
}

export const asLocale = (lang: string): Locale => (isLocale(lang) ? lang : "en");

/** Structured data strictly grounded in verified on-page business info (no invented ratings or prices). */
export function agencyJsonLd(locale: Locale, settings: { phone: string; description: string | null; descriptionVi: string | null }) {
  const description = locale === "vi"
    ? (settings.descriptionVi ?? settings.description ?? "")
    : (settings.description ?? "");
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: BRAND,
    url: `${siteUrl}/${locale}`,
    image: `${siteUrl}/images/brand.webp`,
    logo: `${siteUrl}/images/logo.webp`,
    telephone: settings.phone,
    description,
    address: {
      "@type": "PostalAddress",
      streetAddress: ADDRESS,
      addressLocality: "Da Nang",
      addressCountry: "VN",
    },
    areaServed: ["Da Nang", "Hoi An", "Hue", "Central Vietnam"],
    sameAs: [FACEBOOK_URL],
  };
}

export function tourJsonLd(
  locale: Locale,
  service: { id: string; name: string; description: string; image: string; price: number | null },
  stops: { name: string; text: string }[],
  settings: { phone: string },
) {
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: service.name,
    description: service.description,
    url: `${siteUrl}/${locale}/tours/${service.id}`,
    image: `${siteUrl}${imgPath(service.image)}`,
    provider: {
      "@type": "TravelAgency",
      name: BRAND,
      url: `${siteUrl}/${locale}`,
      telephone: settings.phone,
    },
    ...(stops.length > 0
      ? {
          itinerary: {
            "@type": "ItemList",
            numberOfItems: stops.length,
            itemListElement: stops.map((stop, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: stop.name,
              description: stop.text,
            })),
          },
        }
      : {}),
    ...(service.price != null
      ? {
          offers: {
            "@type": "Offer",
            price: service.price,
            priceCurrency: "VND",
            url: `${siteUrl}/${locale}/tours/${service.id}`,
          },
        }
      : {}),
  };
}

/** A destination guide: the place, its stops as attractions, and the breadcrumb trail. */
export function guideJsonLd(
  locale: Locale,
  guide: { id: string; name: string; intro: string; image: string | null; spots: { name: string; body: string; image: string | null }[] },
  crumbs: { home: string; list: string },
) {
  const url = `${siteUrl}/${locale}/destinations/${guide.id}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "TouristDestination",
      name: guide.name,
      description: guide.intro,
      url,
      ...(guide.image ? { image: `${siteUrl}${guide.image}` } : {}),
      containedInPlace: { "@type": "Country", name: "Vietnam" },
      includesAttraction: guide.spots.map((s) => ({
        "@type": "TouristAttraction",
        name: s.name,
        description: s.body,
        ...(s.image ? { image: `${siteUrl}${s.image}` } : {}),
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: crumbs.home, item: `${siteUrl}/${locale}` },
        { "@type": "ListItem", position: 2, name: crumbs.list, item: `${siteUrl}/${locale}/destinations` },
        { "@type": "ListItem", position: 3, name: guide.name, item: url },
      ],
    },
  ];
}
