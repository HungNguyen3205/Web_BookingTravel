// No "server-only" marker: the db scripts (tsx) use this too. sharp cannot run in a browser anyway.
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import sharp from "sharp";
import { db, schema } from "@/db";
import { slugify } from "./media-url";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const LARGE = 2000;
const SMALL = 760;

export type MediaMeta = { alt?: string | null; altVi?: string | null; altKo?: string | null; credit?: string | null; source?: string | null; slug?: string };

/**
 * Store one photo in the database: auto-rotated, resized to ≤ 2000px and ≤ 760px WebP copies.
 * The same picture stored twice keeps one row (id = hash of the original bytes). Returns the media id.
 */
export async function saveMedia(input: Uint8Array, meta: MediaMeta = {}): Promise<string> {
  const id = createHash("sha256").update(input).digest("hex").slice(0, 16);
  const base = sharp(input, { failOn: "error" }).rotate();
  const [large, small] = await Promise.all([
    base.clone().resize({ width: LARGE, height: LARGE, fit: "inside", withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toBuffer({ resolveWithObject: true }),
    base.clone().resize({ width: SMALL, height: SMALL * 2, fit: "inside", withoutEnlargement: true }).webp({ quality: 74, effort: 5 }).toBuffer({ resolveWithObject: true }),
  ]);
  await db
    .insert(schema.media)
    .values({
      id,
      slug: slugify(meta.slug || meta.alt || "photo"),
      width: large.info.width,
      height: large.info.height,
      data: large.data,
      thumb: small.data,
      thumbWidth: small.info.width,
      thumbHeight: small.info.height,
      alt: meta.alt ?? null,
      altVi: meta.altVi ?? null,
      altKo: meta.altKo ?? null,
      credit: meta.credit ?? null,
      source: meta.source ?? null,
    })
    .onConflictDoNothing();
  return id;
}

/** Google Drive share links → the direct-download URL (the file must be shared as "Anyone with the link"). */
export function directImageUrl(raw: string) {
  const url = new URL(raw.trim());
  if (url.hostname === "drive.google.com" || url.hostname === "docs.google.com") {
    const fileId = url.pathname.match(/\/d\/([\w-]{10,})/)?.[1] ?? url.searchParams.get("id");
    if (fileId) return `https://drive.google.com/uc?export=download&id=${fileId}`;
  }
  return url.toString();
}

const privateHost = (host: string) =>
  host === "localhost" ||
  host.endsWith(".local") ||
  (isIP(host) !== 0 && /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|::1|f[cd])/i.test(host));

/** Download a picture from a public link (website, Google Drive, Wikimedia…) for saveMedia(). */
export async function downloadImage(raw: string): Promise<Uint8Array> {
  const url = new URL(directImageUrl(raw));
  if (!/^https?:$/.test(url.protocol) || privateHost(url.hostname)) throw new Error("Link ảnh không hợp lệ.");
  const res = await fetch(url, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (site image importer)" }, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Không tải được ảnh (HTTP ${res.status}).`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) {
    throw new Error(
      url.hostname.endsWith("google.com")
        ? "Google Drive không trả về ảnh — hãy chia sẻ file ở chế độ “Bất kỳ ai có đường liên kết”."
        : "Link này không phải là một file ảnh.",
    );
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new Error("Ảnh quá lớn (tối đa 25 MB).");
  return bytes;
}
