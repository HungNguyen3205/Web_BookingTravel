import { eq, sql } from "drizzle-orm";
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

/**
 * Uploaded videos (table video_files): /media/{id}/{slug}.mp4. Always answered in byte ranges read straight
 * from the database (at most CHUNK per request), so a 30 MB clip never sits in server memory and phones
 * (which insist on Range requests) can seek. The browser asks for the next piece by itself.
 */
const CHUNK = 2 * 1024 * 1024;
async function video(req: Request, id: string) {
  const f = schema.videoFiles;
  const [meta] = await db.select({ size: f.size, mime: f.mime }).from(f).where(eq(f.id, id)).limit(1);
  if (!meta) return new Response("Not found", { status: 404 });
  const base = { "content-type": meta.mime, "accept-ranges": "bytes", "cache-control": "public, max-age=31536000, immutable", etag: `"${id}"` };
  if (req.method === "HEAD") return new Response(null, { headers: { ...base, "content-length": String(meta.size) } });

  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  let start = 0;
  let end = meta.size - 1;
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(Number(range[2]), meta.size - 1);
    } else {
      start = Math.max(0, meta.size - Number(range[2])); // "bytes=-500": the last 500 bytes
    }
    if (start > end || start >= meta.size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${meta.size}` } });
  }
  end = Math.min(end, start + CHUNK - 1);
  const [row] = await db
    .select({ bytes: sql<Uint8Array>`substring(${f.data} from ${start + 1} for ${end - start + 1})` })
    .from(f)
    .where(eq(f.id, id))
    .limit(1);
  if (!row) return new Response("Not found", { status: 404 });
  const bytes = new Uint8Array(row.bytes);
  return new Response(bytes as BodyInit, {
    status: 206,
    headers: { ...base, "content-length": String(bytes.byteLength), "content-range": `bytes ${start}-${start + bytes.byteLength - 1}/${meta.size}` },
  });
}

export async function HEAD(req: Request, ctx: RouteContext<"/media/[id]/[file]">) {
  const { id, file } = await ctx.params;
  if (!/^[0-9a-f]{16}$/.test(id) || !/\.(mp4|webm)$/.test(file)) return new Response(null, { status: 404 });
  return video(req, id);
}

export async function GET(req: Request, ctx: RouteContext<"/media/[id]/[file]">) {
  const { id, file } = await ctx.params;
  if (/^[0-9a-f]{16}$/.test(id) && /\.(mp4|webm)$/.test(file)) return video(req, id);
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
