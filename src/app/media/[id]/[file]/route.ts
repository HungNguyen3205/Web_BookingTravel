import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Photos stored in the database. URL: /media/{id}/{slug}.webp or /media/{id}/{slug}.sm.webp (small copy).
 * The id is a content hash, so a URL always shows the same picture: browsers and the CDN keep it for a year.
 * A small in-process cache keeps hot photos out of the database.
 */
const cache = new Map<string, Uint8Array>();
let cachedBytes = 0;
const CACHE_LIMIT = 48 * 1024 * 1024;

async function load(id: string, small: boolean) {
  const key = `${id}:${small ? "sm" : "lg"}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const column = small ? schema.media.thumb : schema.media.data;
  const [row] = await db.select({ bytes: column }).from(schema.media).where(eq(schema.media.id, id)).limit(1);
  if (!row) return null;
  const bytes = new Uint8Array(row.bytes);
  if (cachedBytes + bytes.byteLength > CACHE_LIMIT) {
    cache.clear();
    cachedBytes = 0;
  }
  cache.set(key, bytes);
  cachedBytes += bytes.byteLength;
  return bytes;
}

export async function GET(_req: Request, ctx: RouteContext<"/media/[id]/[file]">) {
  const { id, file } = await ctx.params;
  if (!/^[0-9a-f]{16}$/.test(id) || !file.endsWith(".webp")) return new Response("Not found", { status: 404 });
  const bytes = await load(id, file.endsWith(".sm.webp"));
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes as BodyInit, {
    headers: {
      "content-type": "image/webp",
      "content-length": String(bytes.byteLength),
      "cache-control": "public, max-age=31536000, immutable",
      etag: `"${id}${file.endsWith(".sm.webp") ? "s" : "l"}"`,
    },
  });
}
