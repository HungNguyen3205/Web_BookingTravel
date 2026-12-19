import { revalidateTag } from "next/cache";
import { ABOUT_PHOTOS_TAG } from "@/lib/about-photos";
import { AuthError, audit, getCurrentUser, type CurrentUser } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { addTags, deleteItems, listLibrary, removeTags, updateItem, usageOf, type LibraryKind } from "@/lib/admin/library";

/**
 * Admin → Kho ảnh & video (also the "Chọn từ kho" picker in every photo field).
 *   GET                      → { items }            all photos and clips, newest first (no bytes)
 *   GET ?usage={id}          → { places }           where the website shows it
 *   PATCH  { items, name?, tags?, addTags?, removeTags? }
 *   DELETE { items, force? } → 409 { inUse } when something still shows one of them and force is not set
 * Uploads go through /api/admin/upload. Same rights as uploading: tours or website content.
 */
type Ref = { kind: LibraryKind; id: string };

async function user(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) throw new AuthError("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
  if (!can(u.role, "services") && !can(u.role, "content")) throw new AuthError("Bạn không có quyền dùng kho ảnh.");
  return u;
}
const denied = (e: unknown) => {
  if (e instanceof AuthError) return Response.json({ error: e.message }, { status: 401 });
  throw e;
};

function refs(body: unknown): Ref[] {
  const list = (body as { items?: unknown })?.items;
  if (!Array.isArray(list)) return [];
  return list.filter((r): r is Ref => (r?.kind === "image" || r?.kind === "video") && typeof r?.id === "string" && /^[0-9a-f]{16}$/.test(r.id)).slice(0, 500);
}
const byKind = (items: Ref[], kind: LibraryKind) => items.filter((r) => r.kind === kind).map((r) => r.id);

export async function GET(request: Request) {
  try {
    await user();
  } catch (e) {
    return denied(e);
  }
  const usage = new URL(request.url).searchParams.get("usage");
  if (usage) {
    if (!/^[0-9a-f]{16}$/.test(usage)) return Response.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
    return Response.json({ places: await usageOf(usage) });
  }
  return Response.json({ items: await listLibrary() }, { headers: { "cache-control": "no-store" } });
}

export async function PATCH(request: Request) {
  let u;
  try {
    u = await user();
  } catch (e) {
    return denied(e);
  }
  const body = await request.json().catch(() => null);
  const items = refs(body);
  if (!items.length) return Response.json({ error: "Chưa chọn ảnh / video nào." }, { status: 400 });
  const {
    name,
    tags,
    addTags: add,
    removeTags: remove,
  } = body as {
    name?: string;
    tags?: string[];
    addTags?: string[];
    removeTags?: string[];
  };

  if (name !== undefined || tags !== undefined) {
    if (items.length !== 1) return Response.json({ error: "Đổi tên từng mục một." }, { status: 400 });
    await updateItem(items[0].kind, items[0].id, {
      name: typeof name === "string" ? name : undefined,
      tags: Array.isArray(tags) ? tags : undefined,
    });
  }
  for (const kind of ["image", "video"] as const) {
    const ids = byKind(items, kind);
    if (Array.isArray(add)) await addTags(kind, ids, add);
    if (Array.isArray(remove)) await removeTags(kind, ids, remove);
  }
  revalidateTag(ABOUT_PHOTOS_TAG, { expire: 0 }); // alt texts of the home page collage
  await audit(u.id, "update", "library", items.length === 1 ? items[0].id : null, { count: items.length, name, tags, addTags: add, removeTags: remove });
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  let u;
  try {
    u = await user();
  } catch (e) {
    return denied(e);
  }
  const body = await request.json().catch(() => null);
  const items = refs(body);
  if (!items.length) return Response.json({ error: "Chưa chọn ảnh / video nào." }, { status: 400 });

  if (!(body as { force?: boolean }).force) {
    const inUse: { id: string; places: string[] }[] = [];
    for (const r of items) {
      const places = await usageOf(r.id);
      if (places.length) inUse.push({ id: r.id, places });
    }
    if (inUse.length) return Response.json({ inUse }, { status: 409 });
  }
  await deleteItems("image", byKind(items, "image"));
  await deleteItems("video", byKind(items, "video"));
  revalidateTag(ABOUT_PHOTOS_TAG, { expire: 0 });
  await audit(u.id, "delete", "library", items.length === 1 ? items[0].id : null, { items });
  return Response.json({ ok: true, deleted: items.length });
}
