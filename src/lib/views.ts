import type { Catalog, CatalogService, ItineraryDay } from "./catalog";
import { pick, type Locale } from "./i18n";
import { koDays, koService, koSettings } from "./ko-content";

/** Catalog rows resolved to one language — what page components render. */
export type ServiceView = {
  id: string;
  type: CatalogService["type"];
  name: string;
  duration: string;
  description: string;
  image: string;
  price: number | null;
};
export type DayView = { dayNumber: number; title: string; details: string; image: string };

/**
 * Real photos (public/images/places) shown for each tour instead of the poster-style flyers.
 * Falls back to the image stored in the admin when a tour has no entry here.
 */
const tourPhotos: Record<string, string> = {
  "5-day": "places/hoi-an-river.jpg",
  heritage: "places/hoi-an.jpg",
  bana: "places/ba-na-hills.jpg",
  hue: "places/hue.jpg",
  danang: "places/son-tra.jpg",
  airport: "places/da-nang.jpg",
  "private-car": "places/road-trip.jpg",
  custom: "places/hai-van-pass.jpg",
};
const dayPhotos: Record<number, string> = {
  1: "places/da-nang.jpg",
  2: "places/hoi-an.jpg",
  3: "places/ba-na-hills.jpg",
  4: "places/hue.jpg",
  5: "places/son-tra.jpg",
};

export const serviceImage = (id: string, stored: string | null) => tourPhotos[id] ?? stored ?? "brand.webp";

export function viewService(locale: Locale, s: CatalogService): ServiceView {
  const ko = locale === "ko" ? koService(s.id, s.duration) : {};
  return {
    id: s.id,
    type: s.type,
    name: pick(locale, s.name, s.nameVi, ko.name),
    duration: pick(locale, s.duration, s.durationVi, ko.duration),
    description: pick(locale, s.description, s.descriptionVi, ko.description),
    image: serviceImage(s.id, s.image),
    price: s.price,
  };
}

export const viewServices = (locale: Locale, services: CatalogService[]) => services.map((s) => viewService(locale, s));

export const viewDays = (locale: Locale, days: ItineraryDay[]): DayView[] =>
  days.map((d) => ({
    dayNumber: d.dayNumber,
    title: pick(locale, d.title, d.titleVi, koDays[d.dayNumber]?.title),
    details: pick(locale, d.details, d.detailsVi, koDays[d.dayNumber]?.details),
    image: dayPhotos[d.dayNumber] ?? d.image ?? `day-${d.dayNumber}.webp`,
  }));

export const viewHero = (locale: Locale, settings: Catalog["settings"]) => ({
  hero: pick(locale, settings.hero, settings.heroVi, koSettings.hero),
  description: pick(locale, settings.description, settings.descriptionVi, koSettings.description),
});

/** Pick one language out of an { en, vi, ko } object. */
export const l3 = (locale: Locale, o: { en: string; vi: string; ko: string }) => o[locale];
