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
  const [settings, serviceRows, itinerary, content] = await Promise.all([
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
        duration: services.duration,
        durationVi: services.durationVi,
        description: services.description,
        descriptionVi: services.descriptionVi,
        image: services.image,
        price: services.price,
      })
      .from(services)
      .where(eq(services.active, true))
      .orderBy(asc(services.sortOrder), asc(services.name)),
    db
      .select({
        dayNumber: itineraryDays.dayNumber,
        title: itineraryDays.title,
        titleVi: itineraryDays.titleVi,
        details: itineraryDays.details,
        detailsVi: itineraryDays.detailsVi,
        image: itineraryDays.image,
      })
      .from(itineraryDays)
      .where(eq(itineraryDays.serviceId, SIGNATURE_TOUR_ID))
      .orderBy(asc(itineraryDays.dayNumber)),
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
  return { settings, services: serviceRows, itinerary, content };
}

export type Catalog = Awaited<ReturnType<typeof getCatalog>>;
export type CatalogService = Catalog["services"][number];
export type ItineraryDay = Catalog["itinerary"][number];
