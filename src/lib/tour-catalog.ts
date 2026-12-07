import { customerTourById } from "./customer-tours";
import { destinations, getDestination } from "./destinations";
import type { Locale } from "./i18n";
import { tourDetails } from "./tour-details";
import type { TourCategory } from "./tour-categories";
import type { ServiceView } from "./views";

export * from "./tour-categories";

export function categoryOf(s: Pick<ServiceView, "id" | "type">): TourCategory {
  if (s.type === "transfer") return "transfer";
  const days = customerTourById.get(s.id)?.days ?? null;
  return days != null && days > 1 ? "multi" : "day";
}

/** Destination slugs (from lib/destinations) a service visits. */
export function destinationsOf(id: string): string[] {
  const set = new Set<string>([
    ...(customerTourById.get(id)?.destinations ?? []),
    ...(tourDetails[id]?.destinations ?? []),
    ...destinations.filter((d) => d.tours.includes(id)).map((d) => d.slug),
  ]);
  return [...set];
}

/** The destinations offered as filters (the ones guests ask about most). */
export const FILTER_DESTINATIONS = ["da-nang", "hoi-an", "hue", "ba-na-hills", "son-tra", "hai-van-pass"] as const;

export const isFilterDestination = (v: unknown): v is (typeof FILTER_DESTINATIONS)[number] =>
  typeof v === "string" && (FILTER_DESTINATIONS as readonly string[]).includes(v);

/** What a tour card needs, computed on the server so client components stay small. */
export type TourCardData = ServiceView & { category: TourCategory; places: string[]; placeNames: string[] };

export function toCardData(locale: Locale, s: ServiceView): TourCardData {
  const places = destinationsOf(s.id);
  const placeNames = places.map((slug) => getDestination(slug)?.name[locale]).filter((n): n is string => !!n);
  return { ...s, category: categoryOf(s), places, placeNames };
}

/** Destination filter options resolved to one language (keeps lib/destinations out of client bundles). */
export const destinationOptions = (locale: Locale) =>
  FILTER_DESTINATIONS.map((slug) => ({ slug, name: getDestination(slug)?.name[locale] ?? slug }));

