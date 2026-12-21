import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";

export const CATALOG_TAG = "catalog";
export const SIGNATURE_TOUR_ID = "5-day";

/**
 * Everything the public website shows, read in one cached call.
 * Cached in server memory for an hour; admin edits call revalidateTag(CATALOG_TAG) to refresh at once.
 */
export async function getCatalog() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  const { siteSettings, services, itineraryDays, contentBlocks } = schema;
  const [settings, serviceRows, allItinerary, content] = await Promise.all([
    db
      .select({
        brand: siteSettings.brand,
        phone: siteSettings.phone,
        whatsapp: siteSettings.whatsapp,
        zalo: siteSettings.zalo,
        contact: siteSettings.contact,
        hero: siteSettings.hero,
        heroVi: siteSettings.heroVi,
        description: siteSettings.description,
        descriptionVi: siteSettings.descriptionVi,
      })
      .from(siteSettings)
      .where(eq(siteSettings.id, "site"))
      .then((rows) => rows[0]),
    db
      .select({
        id: services.id,
        type: services.type,
        name: services.name,
        nameVi: services.nameVi,
        nameKo: services.nameKo,
        duration: services.duration,
        durationVi: services.durationVi,
        durationKo: services.durationKo,
        description: services.description,
        descriptionVi: services.descriptionVi,
        descriptionKo: services.descriptionKo,
        image: services.image,
        days: services.days,
        price: services.price,
        featured: services.featured,
        joinTour: services.joinTour,
        program: services.program,
      })
      .from(services)
      .where(eq(services.active, true))
      .orderBy(asc(services.sortOrder), asc(services.name)),
    db
      .select({
        serviceId: itineraryDays.serviceId,
        dayNumber: itineraryDays.dayNumber,
        title: itineraryDays.title,
        titleVi: itineraryDays.titleVi,
        titleKo: itineraryDays.titleKo,
        details: itineraryDays.details,
        detailsVi: itineraryDays.detailsVi,
        detailsKo: itineraryDays.detailsKo,
        image: itineraryDays.image,
      })
      .from(itineraryDays)
      .orderBy(asc(itineraryDays.serviceId), asc(itineraryDays.dayNumber)),
    db
      .select({
        id: contentBlocks.id,
        title: contentBlocks.title,
        titleVi: contentBlocks.titleVi,
        body: contentBlocks.body,
        bodyVi: contentBlocks.bodyVi,
      })
      .from(contentBlocks)
      .where(eq(contentBlocks.published, true))
      .orderBy(asc(contentBlocks.sortOrder)),
  ]);

  if (!settings) throw new Error("Site settings missing — run `npm run db:seed`.");
  return { settings, services: serviceRows, allItinerary, itinerary: allItinerary.filter((day) => day.serviceId === SIGNATURE_TOUR_ID), content };
}

export type Catalog = Awaited<ReturnType<typeof getCatalog>>;
export type CatalogService = Catalog["services"][number];
export type ItineraryDay = Catalog["itinerary"][number];
