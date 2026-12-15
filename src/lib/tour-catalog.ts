import { customerTourById } from "./customer-tours";
import { destinations, getDestination } from "./destinations";
import type { Locale } from "./i18n";
import { tourDetails } from "./tour-details";
import type { TourCategory } from "./tour-categories";
import type { ServiceView } from "./views";

export * from "./tour-categories";

type Timed = Pick<ServiceView, "id" | "type"> & { days?: number | null };
/** Days set in the admin (already on a ServiceView), else the built-in itinerary. */
const storedDays = (s: Timed) => s.days ?? customerTourById.get(s.id)?.days ?? null;

export function categoryOf(s: Timed): TourCategory {
  if (s.type === "transfer") return "transfer";
  const days = storedDays(s);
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
export const FILTER_DESTINATIONS = ["da-nang", "hoi-an", "hue", "quang-binh", "ba-na-hills", "my-son", "son-tra", "hai-van-pass"] as const;

export const isFilterDestination = (v: unknown): v is (typeof FILTER_DESTINATIONS)[number] =>
  typeof v === "string" && (FILTER_DESTINATIONS as readonly string[]).includes(v);

/** What a tour card needs, computed on the server so client components stay small. */
export type TourCardData = ServiceView & { category: TourCategory; places: string[]; placeNames: string[]; days: number | null };

/** Length in days: from the customer itinerary, else 1 for same-day tours; null for transfers. */
export function daysOf(s: Timed): number | null {
  const days = storedDays(s);
  if (days != null) return days;
  return categoryOf(s) === "day" ? 1 : null;
}

export function toCardData(locale: Locale, s: ServiceView): TourCardData {
  const places = destinationsOf(s.id);
  const placeNames = places.map((slug) => getDestination(slug)?.name[locale]).filter((n): n is string => !!n);
  return { ...s, category: categoryOf(s), places, placeNames, days: daysOf(s) };
}

/** Give each card a distinct cover, using photos from its own itinerary before destination photos. */
export function uniqueTourCardImages<T extends TourCardData>(
  tours: T[],
  itinerary: { serviceId: string; image: string | null }[],
): T[] {
  const used = new Set<string>();
  return tours.map((tour) => {
    const ownPhotos = itinerary.filter((day) => day.serviceId === tour.id).map((day) => day.image);
    const builtInPhotos = customerTourById.get(tour.id)?.stops.map((stop) => stop.image) ?? [];
    const placePhotos = tour.places.map((slug) => getDestination(slug)?.image);
    const candidates = [tour.image, ...ownPhotos, ...builtInPhotos, ...placePhotos,
      ...(tour.places.includes("ba-na-hills") ? ["/videos/golden-bridge.jpg"] : []),
    ];
    const image = candidates.find((photo): photo is string => !!photo && !used.has(photo)) ?? tour.image;
    used.add(image);
    return { ...tour, image };
  });
}

/** Destination filter options resolved to one language (keeps lib/destinations out of client bundles). */
export const destinationOptions = (locale: Locale) =>
  FILTER_DESTINATIONS.map((slug) => ({ slug, name: getDestination(slug)?.name[locale] ?? slug, image: getDestination(slug)?.image || null }));


/**
 * Everything the hero search can suggest, in one language: the filter destinations (→ /tours?dest=), every tour
 * (→ its page) and the service pages. `text` is what the query is matched against (names in all three languages
 * for places, so "Hoi An" also finds "Hội An").
 */
export function searchIndex(
  locale: Locale,
  tours: TourCardData[],
  services: { slug: string; name: string; short: string; image: string }[],
): import("./search").SearchItem[] {
  const base = `/${locale}`;
  const counted = (slug: string) => tours.filter((t) => t.places.includes(slug)).length;
  const places = FILTER_DESTINATIONS.map((slug) => {
    const d = getDestination(slug);
    const n = counted(slug);
    return {
      kind: "place" as const,
      title: d?.name[locale] ?? slug,
      sub: `${d?.tagline[locale] ?? ""}${n ? ` · ${n} tour` : ""}`,
      href: `${base}/tours?dest=${slug}`,
      image: d?.image || null,
      text: d ? [d.name.en, d.name.vi, d.name.ko, d.tagline[locale], slug.replace(/-/g, " ")].join(" ") : slug,
    };
  });
  const trips = tours.map((t) => ({
    kind: "tour" as const,
    title: t.name,
    sub: [t.duration, t.placeNames.slice(0, 3).join(" · ")].filter(Boolean).join(" — "),
    href: `${base}/tours/${t.id}`,
    image: t.image ?? null,
    text: [t.name, t.description, t.duration, ...t.placeNames, ...t.places.map((p) => [getDestination(p)?.name.en, getDestination(p)?.name.vi].join(" "))].join(" "),
  }));
  const extras = services.map((s) => ({ kind: "service" as const, title: s.name, sub: s.short, href: `${base}/services/${s.slug}`, image: s.image, text: `${s.name} ${s.short}` }));
  return [...places, ...trips, ...extras];
}
