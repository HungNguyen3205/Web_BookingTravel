// Shared by scripts/import-guide-images.ts — no "server-only" marker.
import { readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { guideSeeds, type ImageSource } from "@/db/guide-data";
import { seedGuides } from "@/db/guide-seed";
import { downloadImage, saveMedia } from "./media";
import { mediaSrc, slugify } from "./media-url";

/**
 * Store the photos of a folder in the `media` table: destination guide posters and stops (src/db/guide-data.ts)
 * and tour covers (tour-{tour id}.png). Filled slots are skipped, so it is safe to re-run.
 */
export async function importPhotos(dirs: string[], log: (line: string) => void = console.log) {
  const files = dirs.flatMap((dir) => readdirSync(dir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).map((f) => join(dir, f)));

  async function load(src: ImageSource) {
    if (src.url) return { bytes: await downloadImage(src.url), source: src.url };
    const match = files.find((f) => f.slice(0, -extname(f).length).endsWith(src.file!));
    if (!match) return null;
    return { bytes: new Uint8Array(readFileSync(match)), source: match.split(/[\\/]/).pop()! };
  }

  await seedGuides(db);
  let stored = 0;
  const missing: string[] = [];

  for (const g of guideSeeds) {
    const [dest] = await db.select().from(schema.destinations).where(eq(schema.destinations.id, g.id));
    if (g.art && dest && !dest.artId) {
      const got = await load(g.art);
      if (got) {
        const id = await saveMedia(got.bytes, {
          slug: `${g.id}-art`,
          alt: `${g.name.en} — ${g.tagline.en}`,
          altVi: `${g.name.vi} — ${g.tagline.vi}`,
          altKo: `${g.name.ko} — ${g.tagline.ko}`,
          source: got.source,
        });
        await db.update(schema.destinations).set({ artId: id, artHasTitle: g.art.hasTitle }).where(eq(schema.destinations.id, g.id));
        stored++;
      } else missing.push(`${g.id} poster (${g.art.file ?? g.art.url})`);
    }
    for (const [n, s] of g.spots.entries()) {
      const sortOrder = (n + 1) * 10;
      const [spot] = await db
        .select()
        .from(schema.destinationSpots)
        .where(and(eq(schema.destinationSpots.destinationId, g.id), eq(schema.destinationSpots.sortOrder, sortOrder)));
      if (!spot || spot.mediaId) continue;
      try {
        const got = await load(s.image);
        if (!got) {
          missing.push(`${g.id} · ${s.name.en} (${s.image.file})`);
          continue;
        }
        const id = await saveMedia(got.bytes, {
          slug: `${s.name.en} ${g.name.en}`,
          alt: `${s.name.en}, ${g.name.en}`,
          altVi: `${s.name.vi}, ${g.name.vi}`,
          altKo: `${s.name.ko}, ${g.name.ko}`,
          credit: s.image.credit ?? null,
          source: got.source,
        });
        await db.update(schema.destinationSpots).set({ mediaId: id }).where(eq(schema.destinationSpots.id, spot.id));
        stored++;
        log(`✓ ${g.id} · ${s.name.en}`);
      } catch (e) {
        missing.push(`${g.id} · ${s.name.en}: ${(e as Error).message}`);
      }
    }
  }

  // Tour covers: tour-{id}.png → that tour's photo, unless the admin already chose a database photo for it.
  const services = await db.select({ id: schema.services.id, name: schema.services.name, nameVi: schema.services.nameVi, image: schema.services.image }).from(schema.services);
  for (const f of files) {
    const name = f.split(/[\\/]/).pop()!;
    const tourId = name.match(/^tour-(.+)\.\w+$/)?.[1];
    if (!tourId) continue;
    const service = services.find((s) => s.id === tourId);
    if (!service) {
      missing.push(`${name} — no tour with the id "${tourId}"`);
      continue;
    }
    if (service.image?.startsWith("/media/")) continue;
    const id = await saveMedia(new Uint8Array(readFileSync(f)), { slug: service.name, alt: service.name, altVi: service.nameVi, source: name });
    await db.update(schema.services).set({ image: mediaSrc({ id, slug: slugify(service.name) }) }).where(eq(schema.services.id, service.id));
    stored++;
    log(`✓ tour · ${service.name}`);
  }

  return { stored, missing };
}
