import type { Catalog, CatalogService, ItineraryDay } from "./catalog";
import { pick, resolveText, type Locale } from "./i18n";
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
  /** also sold as a join-in daily tour (tour ghép) */
  joinTour: boolean;
  badge?: string;
  /** length in days: set in the admin, else from the built-in itinerary; null = unknown (treated as a day tour) */
  days: number | null;
  autoName?: boolean;
  autoDescription?: boolean;
  autoDuration?: boolean;
  nameSource?: Locale | null;
  descriptionSource?: Locale | null;
  durationSource?: Locale | null;
};
export type DayView = { dayNumber: number; title: string; details: string; image: string; titleSource: Locale | null; detailsSource: Locale | null };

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
  const name = resolveText(locale, s.name, s.nameVi, s.nameKo || ko.name);
  const duration = resolveText(locale, s.duration, s.durationVi, s.durationKo || ko.duration);
  const description = resolveText(locale, s.description, s.descriptionVi, s.descriptionKo || ko.description);
  return {
    id: s.id,
    type: s.type,
    // Korean typed in the admin wins; else the built-in translation; else English
    name: name.text,
    duration: duration.text,
    description: description.text,
    image: serviceImage(s.id, s.image),
    price: s.price,
    featured: s.featured,
    joinTour: s.joinTour,
    badge: customer?.badge?.[locale],
    days: s.days ?? customer?.days ?? null,
    autoName: !!name.source,
    autoDescription: !!description.source,
    autoDuration: !!duration.source,
    nameSource: name.source,
    descriptionSource: description.source,
    durationSource: duration.source,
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
  const title = resolveText(locale, d.title, d.titleVi, d.titleKo || ko?.title);
  const details = resolveText(locale, d.details, d.detailsVi, d.detailsKo || ko?.details);
  return {
    dayNumber: d.dayNumber,
    title: title.text,
    details: details.text,
    image: d.image || fallback,
    titleSource: title.source,
    detailsSource: details.source,
  };
});

export const viewHero = (locale: Locale, settings: Catalog["settings"]) => ({
  hero: pick(locale, settings.hero, settings.heroVi, koSettings.hero),
  description: pick(locale, settings.description, settings.descriptionVi, koSettings.description),
});

/** Pick one language out of an { en, vi, ko } object. */
export const l3 = (locale: Locale, o: { en: string; vi: string; ko: string }) => o[locale];
