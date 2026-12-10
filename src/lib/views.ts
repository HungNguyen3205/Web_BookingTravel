import type { Catalog, CatalogService, ItineraryDay } from "./catalog";
import { pick, type Locale } from "./i18n";
import { koService, koSettings } from "./ko-content";
import { customerTourById } from "./customer-tours";
import { servicePhotos } from "./service-photos";

/** Catalog rows resolved to one language — what page components render. */
export type ServiceView = {
  id: string;
  type: CatalogService["type"];
  name: string;
  duration: string;
  description: string;
  image: string;
  price: number | null;
  featured: boolean;
  badge?: string;
  /** length in days: set in the admin, else from the built-in itinerary; null = unknown (treated as a day tour) */
  days: number | null;
};
export type DayView = { dayNumber: number; title: string; details: string; image: string };

/** Admin-selected images always take priority; migration handles the old poster defaults once. */
export const serviceImage = (id: string, stored: string | null) =>
  stored || customerTourById.get(id)?.image || servicePhotos[id] || "brand.webp";

export function viewService(locale: Locale, s: CatalogService): ServiceView {
  const customer = customerTourById.get(s.id);
  const ko = locale !== "ko" ? {} : customer ? {
    name: s.name === customer.name.en ? customer.name.ko : undefined,
    duration: s.duration === customer.duration.en ? customer.duration.ko : undefined,
    description: s.description === customer.description.en ? customer.description.ko : undefined,
  } : koService(s.id, s.duration);
  return {
    id: s.id,
    type: s.type,
    // Korean typed in the admin wins; else the built-in translation; else English
    name: pick(locale, s.name, s.nameVi, s.nameKo || ko.name),
    duration: pick(locale, s.duration, s.durationVi, s.durationKo || ko.duration),
    description: pick(locale, s.description, s.descriptionVi, s.descriptionKo || ko.description),
    image: serviceImage(s.id, s.image),
    price: s.price,
    featured: s.featured,
    badge: customer?.badge?.[locale],
    days: s.days ?? customer?.days ?? null,
  };
}

export const viewServices = (locale: Locale, services: CatalogService[]) => services.map((s) => viewService(locale, s));

export const viewDays = (locale: Locale, days: ItineraryDay[]): DayView[] => days.map((d) => {
  const customer = customerTourById.get(d.serviceId);
  const source = customer?.stops[d.dayNumber - 1];
  const ko = customer ? {
    title: d.title === source?.name.en ? source?.name.ko : undefined,
    details: d.details === source?.text.en ? source?.text.ko : undefined,
  } : undefined;
  const fallback = source?.image ?? serviceImage(d.serviceId, null);
  return {
    dayNumber: d.dayNumber,
    title: pick(locale, d.title, d.titleVi, d.titleKo || ko?.title),
    details: pick(locale, d.details, d.detailsVi, d.detailsKo || ko?.details),
    image: d.image || fallback,
  };
});

export const viewHero = (locale: Locale, settings: Catalog["settings"]) => ({
  hero: pick(locale, settings.hero, settings.heroVi, koSettings.hero),
  description: pick(locale, settings.description, settings.descriptionVi, koSettings.description),
});

/** Pick one language out of an { en, vi, ko } object. */
export const l3 = (locale: Locale, o: { en: string; vi: string; ko: string }) => o[locale];
