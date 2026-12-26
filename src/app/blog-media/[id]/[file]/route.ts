import { getCurrentUser } from "@/lib/auth/dal";
import { siteAccess } from "@/lib/blog/access";
import { assetBytes, readAsset } from "@/lib/blog/media";

/**
 * Photos of Blog Studio articles. Public only while a published article shows them; otherwise the visitor must be signed in
 * with access to that website. A refused photo answers 404, like one that does not exist.
 */
export async function GET(request: Request, ctx: RouteContext<"/blog-media/[id]/[file]">) {
  const { id, file } = await ctx.params;
  const missing = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  const size = file === "lg.webp" ? "lg" : file === "sm.webp" ? "sm" : null;
  if (!size || !/^[\w-]{8,64}$/.test(id)) return missing();
  const user = await getCurrentUser();
  const asset = await readAsset(id);
  if (!asset) return missing();
  if (!asset.isPublic && !(user && (await siteAccess(user, asset.siteId).catch(() => null)))) return missing();
  const etag = `"${id}-${size}"`;
  const headers = { etag, "cache-control": asset.isPublic ? "public, max-age=86400" : "private, no-cache", "x-content-type-options": "nosniff" };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  const bytes = await assetBytes(asset, size);
  if (!bytes) return missing();
  return new Response(bytes as BodyInit, { headers: { ...headers, "content-type": "image/webp", "content-length": String(bytes.byteLength) } });
}
