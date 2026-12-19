"use server";

import { eq, inArray } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db, schema } from "@/db";
import { ABOUT_FRAMES, ABOUT_PHOTOS_TAG } from "@/lib/about-photos";
import { guard, type ActionState } from "@/lib/admin/action";
import { audit } from "@/lib/auth/dal";
import { mediaIdOf } from "@/lib/library-tags";

/** Save the four photos of the home page "about" collage. All empty = back to the built-in layout. */
export async function saveHomePhotos(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const ids = Array.from({ length: ABOUT_FRAMES }, (_, i) => mediaIdOf(String(form.get(`photo${i}`) ?? "")));
  const chosen = ids.filter((id) => id !== null);
  if (chosen.length && chosen.length < ABOUT_FRAMES) {
    return { message: `Còn thiếu ảnh ở khung ${ids.flatMap((id, i) => (id ? [] : [i + 1])).join(", ")}. Cần đủ ${ABOUT_FRAMES} ảnh.` };
  }
  if (chosen.length) {
    const found = await db.select({ id: schema.media.id }).from(schema.media).where(inArray(schema.media.id, chosen));
    if (found.length !== new Set(chosen).size) return { message: "Có ảnh đã bị xóa khỏi kho, vui lòng chọn lại." };
  }
  const updated = await db.update(schema.siteSettings).set({ aboutPhotos: chosen }).where(eq(schema.siteSettings.id, "site")).returning({ id: schema.siteSettings.id });
  if (!updated.length) return { message: "Chưa có cài đặt website." };
  updateTag(ABOUT_PHOTOS_TAG);
  await audit(auth.user.id, "update", "home_photos", "site", { photos: chosen });
  return { ok: true, message: chosen.length ? "Đã lưu — trang chủ đã đổi ảnh." : "Đã lưu — trang chủ dùng lại 2 ảnh mặc định." };
}
