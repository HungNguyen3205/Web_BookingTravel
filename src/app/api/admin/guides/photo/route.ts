import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { db, schema } from "@/db";
import { AuthError, audit, requireAction } from "@/lib/auth/dal";
import { GUIDES_TAG } from "@/lib/guides";
import { downloadImage, MAX_UPLOAD_BYTES, saveMedia } from "@/lib/media";

/**
 * Admin → Điểm đến: replace the poster of a destination (landscape, or the portrait one for phones) or the photo of one stop,
 * from an uploaded file, a link (website, Google Drive shared "anyone with the link") or a photo already in
 * Kho ảnh & video (`mediaId`). The replaced photo stays in the library (it may be used elsewhere).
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
  const picked = String(form.get("mediaId") ?? "");

  let label: { slug: string; alt: string; altVi: string; altKo: string | null } | null = null;
  if (target === "art" || target === "art-mobile") {
    const [d] = await db.select().from(schema.destinations).where(eq(schema.destinations.id, id));
    if (d) label = { slug: `${d.id}-${target}`, alt: `${d.name} — ${d.tagline}`, altVi: `${d.nameVi} — ${d.taglineVi}`, altKo: d.nameKo && d.taglineKo ? `${d.nameKo} — ${d.taglineKo}` : null };
  } else if (target === "spot") {
    const [s] = await db
      .select({ s: schema.destinationSpots, d: schema.destinations })
      .from(schema.destinationSpots)
      .innerJoin(schema.destinations, eq(schema.destinations.id, schema.destinationSpots.destinationId))
      .where(eq(schema.destinationSpots.id, Number(id)));
    if (s) label = { slug: `${s.s.name} ${s.d.name}`, alt: `${s.s.name}, ${s.d.name}`, altVi: `${s.s.nameVi}, ${s.d.nameVi}`, altKo: s.s.nameKo && s.d.nameKo ? `${s.s.nameKo}, ${s.d.nameKo}` : null };
  }
  if (!label) return Response.json({ error: "Không tìm thấy mục cần đổi ảnh." }, { status: 404 });

  let mediaId: string;
  let source: string;
  if (/^[0-9a-f]{16}$/.test(picked)) {
    const [row] = await db.select({ id: schema.media.id }).from(schema.media).where(eq(schema.media.id, picked)).limit(1);
    if (!row) return Response.json({ error: "Ảnh này không còn trong kho." }, { status: 404 });
    mediaId = row.id;
    source = "library";
  } else {
    let bytes: Uint8Array;
    try {
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_UPLOAD_BYTES) throw new Error("Ảnh quá lớn (tối đa 25 MB).");
        bytes = new Uint8Array(await file.arrayBuffer());
        source = file.name;
      } else if (url) {
        bytes = await downloadImage(url);
        source = url;
      } else throw new Error("Chọn một file ảnh, dán link ảnh hoặc chọn từ kho.");
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 400 });
    }
    // a cropped / edited copy of a stored photo keeps that photo's credit unless a new one is typed
    let credit = String(form.get("credit") ?? "").trim() || null;
    const from = String(form.get("from") ?? "");
    if (!credit && /^[0-9a-f]{16}$/.test(from)) {
      const [orig] = await db.select({ credit: schema.media.credit }).from(schema.media).where(eq(schema.media.id, from)).limit(1);
      credit = orig?.credit ?? null;
      source = `edited:${from}`;
    }
    try {
      mediaId = await saveMedia(bytes, { ...label, credit, source });
    } catch {
      return Response.json({ error: "File này không đọc được như một ảnh (hỗ trợ JPG, PNG, WebP, AVIF)." }, { status: 400 });
    }
  }

  if (target === "art") await db.update(schema.destinations).set({ artId: mediaId }).where(eq(schema.destinations.id, id));
  else if (target === "art-mobile") await db.update(schema.destinations).set({ artMobileId: mediaId }).where(eq(schema.destinations.id, id));
  else await db.update(schema.destinationSpots).set({ mediaId }).where(eq(schema.destinationSpots.id, Number(id)));

  revalidateTag(GUIDES_TAG, { expire: 0 });
  await audit(user.id, "update", target === "art" ? "destination_art" : target === "art-mobile" ? "destination_art_mobile" : "destination_spot_photo", id, { mediaId, source });
  return Response.json({ ok: true, mediaId });
}
