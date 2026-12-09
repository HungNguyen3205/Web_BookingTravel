import { inArray } from "drizzle-orm";
import type { Database } from "./index";
import * as schema from "./schema";
import { guideSeeds } from "./guide-data";

/**
 * Insert the default destination guides that are not in the database yet (text only, no photos).
 * A destination the admin already has is never touched, so edits survive every deploy.
 */
export async function seedGuides(db: Database) {
  const existing = new Set(
    (await db.select({ id: schema.destinations.id }).from(schema.destinations).where(inArray(schema.destinations.id, guideSeeds.map((g) => g.id)))).map((r) => r.id),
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
    await db.insert(schema.destinationSpots).values(
      g.spots.map((s, n) => ({
        destinationId: g.id,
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
      })),
    );
  }
  return fresh.length;
}
