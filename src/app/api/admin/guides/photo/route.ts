import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { db, schema } from "@/db";
import { AuthError, audit, requireAction } from "@/lib/auth/dal";
import { GUIDES_TAG } from "@/lib/guides";
import { downloadImage, MAX_UPLOAD_BYTES, saveMedia } from "@/lib/media";

/**
 * Admin → Điểm đến: replace the poster of a destination or the photo of one stop,
 * from an uploaded file or a link (website, Google Drive shared "anyone with the link").
 * A route handler (not a Server Action) so photos of several MB fit; it is outside /admin so the
 * proxy does not buffer it, and it checks the signed-in user itself.
 */
export async function POST(request: Request) {
  let user;
  try {
    user = await requireAction("content");
  } catch (e) {
    if (e instanceof AuthError) return Response.json({ error: e.message }, { status: 401 });
    throw e;
  }
  const form = await request.formData();
  const target = form.get("target");
  const id = String(form.get("id") ?? "");
  const file = form.get("file");
  const url = String(form.get("url") ?? "").trim();

  let label: { slug: string; alt: string; altVi: string; altKo: string | null } | null = null;
  if (target === "art") {
    const [d] = await db.select().from(schema.destinations).where(eq(schema.destinations.id, id));
    if (d) label = { slug: `${d.id}-art`, alt: `${d.name} — ${d.tagline}`, altVi: `${d.nameVi} — ${d.taglineVi}`, altKo: d.nameKo && d.taglineKo ? `${d.nameKo} — ${d.taglineKo}` : null };
  } else if (target === "spot") {
    const [s] = await db
      .select({ s: schema.destinationSpots, d: schema.destinations })
      .from(schema.destinationSpots)
      .innerJoin(schema.destinations, eq(schema.destinations.id, schema.destinationSpots.destinationId))
      .where(eq(schema.destinationSpots.id, Number(id)));
    if (s) label = { slug: `${s.s.name} ${s.d.name}`, alt: `${s.s.name}, ${s.d.name}`, altVi: `${s.s.nameVi}, ${s.d.nameVi}`, altKo: s.s.nameKo && s.d.nameKo ? `${s.s.nameKo}, ${s.d.nameKo}` : null };
  }
  if (!label) return Response.json({ error: "Không tìm thấy mục cần đổi ảnh." }, { status: 404 });

  let bytes: Uint8Array;
  let source: string;
  try {
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_UPLOAD_BYTES) throw new Error("Ảnh quá lớn (tối đa 25 MB).");
      bytes = new Uint8Array(await file.arrayBuffer());
      source = file.name;
    } else if (url) {
      bytes = await downloadImage(url);
      source = url;
    } else throw new Error("Chọn một file ảnh hoặc dán link ảnh.");
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }

  let mediaId: string;
  try {
    mediaId = await saveMedia(bytes, { ...label, credit: String(form.get("credit") ?? "").trim() || null, source });
  } catch {
    return Response.json({ error: "File này không đọc được như một ảnh (hỗ trợ JPG, PNG, WebP, AVIF)." }, { status: 400 });
  }

  let previous: string | null = null;
  if (target === "art") {
    const [d] = await db.select({ artId: schema.destinations.artId }).from(schema.destinations).where(eq(schema.destinations.id, id));
    previous = d?.artId ?? null;
    await db.update(schema.destinations).set({ artId: mediaId }).where(eq(schema.destinations.id, id));
  } else {
    const [s] = await db.select({ mediaId: schema.destinationSpots.mediaId }).from(schema.destinationSpots).where(eq(schema.destinationSpots.id, Number(id)));
    previous = s?.mediaId ?? null;
    await db.update(schema.destinationSpots).set({ mediaId }).where(eq(schema.destinationSpots.id, Number(id)));
  }
  // drop the replaced photo when nothing else shows it
  if (previous && previous !== mediaId) {
    const [art] = await db.select({ id: schema.destinations.id }).from(schema.destinations).where(eq(schema.destinations.artId, previous)).limit(1);
    const [spot] = await db.select({ id: schema.destinationSpots.id }).from(schema.destinationSpots).where(eq(schema.destinationSpots.mediaId, previous)).limit(1);
    if (!art && !spot) await db.delete(schema.media).where(eq(schema.media.id, previous));
  }

  revalidateTag(GUIDES_TAG, { expire: 0 });
  await audit(user.id, "update", target === "art" ? "destination_art" : "destination_spot_photo", id, { mediaId, source });
  return Response.json({ ok: true, mediaId });
}
