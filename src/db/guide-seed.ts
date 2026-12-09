import { inArray, max } from "drizzle-orm";
import type { Database } from "./index";
import * as schema from "./schema";
import { guideSeeds } from "./guide-data";

/**
 * Insert the default destination guides that are not in the database yet (text only, no photos).
 * A destination the admin already has is never touched, so edits survive every deploy.
 */
export async function seedGuides(db: Database) {
  const existing = new Set(
    (
      await db
        .select({ id: schema.destinations.id })
        .from(schema.destinations)
        .where(
          inArray(
            schema.destinations.id,
            guideSeeds.map((g) => g.id),
          ),
        )
    ).map((r) => r.id),
  );
  const fresh = guideSeeds.filter((g) => !existing.has(g.id));
  for (const [i, g] of guideSeeds.entries()) {
    if (existing.has(g.id)) continue;
    await db.insert(schema.destinations).values({
      id: g.id,
      name: g.name.en,
      nameVi: g.name.vi,
      nameKo: g.name.ko,
      tagline: g.tagline.en,
      taglineVi: g.tagline.vi,
      taglineKo: g.tagline.ko,
      intro: g.intro.en,
      introVi: g.intro.vi,
      introKo: g.intro.ko,
      distance: g.distance.en,
      distanceVi: g.distance.vi,
      distanceKo: g.distance.ko,
      artHasTitle: g.art?.hasTitle ?? false,
      sortOrder: (i + 1) * 10,
    });
    await db.insert(schema.destinationSpots).values(g.spots.map(spotRow(g.id)));
  }
  // Stops added to the default guides later: appended after the last stop of a destination that already exists
  // (by position), so stops the admin changed or deleted are never brought back.
  const last = new Map(
    (
      await db
        .select({
          id: schema.destinationSpots.destinationId,
          last: max(schema.destinationSpots.sortOrder),
        })
        .from(schema.destinationSpots)
        .groupBy(schema.destinationSpots.destinationId)
    ).map((r) => [r.id, r.last ?? 0]),
  );
  for (const g of guideSeeds) {
    if (!existing.has(g.id)) continue;
    const rows = g.spots
      .map(spotRow(g.id))
      .filter((r) => r.sortOrder > (last.get(g.id) ?? 0));
    if (rows.length) await db.insert(schema.destinationSpots).values(rows);
  }
  return fresh.length;
}

const spotRow =
  (destinationId: string) =>
  (s: (typeof guideSeeds)[number]["spots"][number], n: number) => ({
    destinationId,
    sortOrder: (n + 1) * 10,
    name: s.name.en,
    nameVi: s.name.vi,
    nameKo: s.name.ko,
    kicker: s.kicker.en,
    kickerVi: s.kicker.vi,
    kickerKo: s.kicker.ko,
    body: s.body.en,
    bodyVi: s.body.vi,
    bodyKo: s.body.ko,
  });
