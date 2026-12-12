/**
 * Export the destination photos to one file, to upload on the live site (Admin → Điểm đến → Nhập gói ảnh).
 *   npm run guides:bundle -- "D:/guide-photos.json.gz"
 * PGlite: stop `npm run dev` first.
 */
import { writeFileSync } from "node:fs";
import { closeDb } from "../src/db";
import { exportGuideBundle } from "../src/lib/guide-bundle";

const out = process.argv[2] ?? "guide-photos.json.gz";
const gz = await exportGuideBundle();
writeFileSync(out, gz);
console.log(`✓ ${out} (${(gz.byteLength / 1024 / 1024).toFixed(1)} MB)`);
// PGlite must be closed before exiting, or its data directory is left half-written
await closeDb();
process.exit(0);
