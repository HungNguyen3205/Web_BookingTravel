/**
 * Fill the destination guides' empty photo slots from src/db/guide-data.ts: files from the photo folders
 * given as arguments (matched by the end of the file name), links downloaded from the web. Photos go into
 * the `media` table — nothing is copied into the code. Safe to re-run: filled slots are skipped.
 *
 *   npm run guides:images -- "D:/Photos/Central Vietnam" "D:/Photos/art"
 *
 * Tour covers: files named tour-{tour id}.png become that tour's photo (also in `media`).
 *
 * PGlite: stop `npm run dev` first (one process at a time).
 */
import { closeDb } from "../src/db";
import { importPhotos } from "../src/lib/photo-import";

const { stored, missing } = await importPhotos(process.argv.slice(2));
console.log(`\n✓ ${stored} photos stored in the database`);
if (missing.length) console.log(`! Not found:\n  - ${missing.join("\n  - ")}`);
// PGlite must be closed before exiting, or its data directory is left half-written
await closeDb();
process.exit(0);
