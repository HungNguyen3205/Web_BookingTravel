"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, optText, reqText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";
import { CATALOG_TAG } from "@/lib/catalog";

/* ---------- CMS blocks ---------- */
const blockInput = z.object({
  title: reqText("Nhập tiêu đề EN", 160),
  titleVi: optText(160),
  body: reqText("Nhập nội dung EN", 8000),
  bodyVi: optText(8000),
  published: checkbox,
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export async function saveBlock(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const parsed = blockInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại nội dung." };
  const id = String(form.get("id") ?? "");
  if (id) {
    const updated = await db.update(schema.contentBlocks).set(parsed.data).where(eq(schema.contentBlocks.id, id)).returning({ id: schema.contentBlocks.id });
    if (!updated.length) return { message: "Nội dung không tồn tại." };
  } else {
    await db.insert(schema.contentBlocks).values(parsed.data);
  }
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, id ? "update" : "create", "content", id || null, { title: parsed.data.title, published: parsed.data.published });
  redirect("/admin/content?saved=1");
}

export async function deleteBlock(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  await db.delete(schema.contentBlocks).where(eq(schema.contentBlocks.id, id));
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, "delete", "content", id);
  redirect("/admin/content?deleted=1");
}

/* ---------- site settings ---------- */
const settingsInput = z.object({
  brand: reqText("Nhập tên thương hiệu", 60),
  phone: reqText("Nhập hotline", 40),
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length >= 8 && v.length <= 15, "Số WhatsApp gồm mã quốc gia, ví dụ 84788989234"),
  zalo: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, "") || null)
    .optional(),
  contact: optText(60),
  hero: reqText("Nhập tiêu đề EN", 120),
  heroVi: reqText("Nhập tiêu đề VI", 120),
  description: reqText("Nhập mô tả EN", 300),
  descriptionVi: reqText("Nhập mô tả VI", 300),
});

export async function saveSettings(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("settings");
  if (!auth.user) return { message: auth.error };
  const parsed = settingsInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  const data = { ...parsed.data, zalo: parsed.data.zalo ?? null };
  await db
    .insert(schema.siteSettings)
    .values({ id: "site", ...data })
    .onConflictDoUpdate({ target: schema.siteSettings.id, set: data });
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, "update", "settings", "site", data);
  return { ok: true, message: "Đã lưu — website đã được cập nhật." };
}
