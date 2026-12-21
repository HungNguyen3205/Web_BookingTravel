import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Which of these image paths are usable: a path outside the media library always is, a /media/{id}/… one once that photo
 * exists (flyers are set by migrations ahead of their upload). One query for the whole list.
 */
export async function mediaPresent(paths: (string | null | undefined)[]) {
  const idOf = (p: string) => p.match(/^\/media\/([0-9a-f]{16})\//)?.[1];
  const ids = [...new Set(paths.flatMap((p) => (p && idOf(p) ? [idOf(p)!] : [])))];
  const found = new Set(ids.length ? (await db.select({ id: schema.media.id }).from(schema.media).where(inArray(schema.media.id, ids))).map((r) => r.id) : []);
  return (p: string) => {
    const id = idOf(p);
    return !id || found.has(id);
  };
}
