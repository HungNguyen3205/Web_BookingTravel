import "server-only";
import { readdir } from "node:fs/promises";
import { join } from "node:path";

/** Image files available in public/images, for the service / itinerary pickers. */
export async function siteImages() {
  try {
    const files = await readdir(join(process.cwd(), "public", "images"));
    return files.filter((f) => /\.(webp|jpe?g|png|avif)$/i.test(f)).sort();
  } catch {
    return [];
  }
}
