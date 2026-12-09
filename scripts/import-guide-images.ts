/**
 * Fill the destination guides' empty photo slots from src/db/guide-data.ts: files from the photo folders
 * given as arguments (matched by the end of the file name), links downloaded from the web. Photos go into
 * the `media` table — nothing is copied into the code. Safe to re-run: filled slots are skipped.
 *
 *   npm run guides:images -- "D:/Photos/Central Vietnam" "D:/Photos/art"
 *
 * PGlite: stop `npm run dev` first (one process at a time).
 */
import { readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { and, eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { guideSeeds, type ImageSource } from "../src/db/guide-data";
import { seedGuides } from "../src/db/guide-seed";
import { downloadImage, saveMedia } from "../src/lib/media";

const dirs = process.argv.slice(2);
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
      console.log(`✓ ${g.id} · ${s.name.en}`);
    } catch (e) {
      missing.push(`${g.id} · ${s.name.en}: ${(e as Error).message}`);
    }
  }
}
console.log(`\n✓ ${stored} photos stored in the database`);
if (missing.length) console.log(`! Not found:\n  - ${missing.join("\n  - ")}`);
process.exit(0);
