import { revalidateTag } from "next/cache";
import { AuthError, audit, requireAction } from "@/lib/auth/dal";
import { exportGuideBundle, importGuideBundle } from "@/lib/guide-bundle";
import { CATALOG_TAG } from "@/lib/catalog";
import { GUIDES_TAG } from "@/lib/guides";

/** Admin → Điểm đến: download every destination photo as one file (backup / move to another server)… */
export async function GET() {
  try {
    await requireAction("content");
  } catch (e) {
    if (e instanceof AuthError) return new Response(e.message, { status: 401 });
    throw e;
  }
  const gz = await exportGuideBundle();
  return new Response(gz as BodyInit, {
    headers: {
      "content-type": "application/gzip",
      "content-disposition": `attachment; filename="guide-photos-${new Date().toISOString().slice(0, 10)}.json.gz"`,
      "cache-control": "no-store",
    },
  });
}

/** …and load such a file: photos are added, empty slots filled (all slots with overwrite=on). */
export async function POST(request: Request) {
  let user;
  try {
    user = await requireAction("content");
  } catch (e) {
    if (e instanceof AuthError) return Response.json({ error: e.message }, { status: 401 });
    throw e;
  }
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Chọn file gói ảnh (.json.gz)." }, { status: 400 });
  if (file.size > 300 * 1024 * 1024) return Response.json({ error: "File quá lớn." }, { status: 400 });
  try {
    const result = await importGuideBundle(new Uint8Array(await file.arrayBuffer()), { overwrite: form.get("overwrite") === "on" });
    revalidateTag(GUIDES_TAG, { expire: 0 });
    revalidateTag(CATALOG_TAG, { expire: 0 }); // tour cover photos
    await audit(user.id, "import", "guide_bundle", null, result);
    return Response.json({ ok: true, ...result });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
