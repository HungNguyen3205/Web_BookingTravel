"use server";

import { count, eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, optMoney, optText, reqText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";
import { CATALOG_TAG } from "@/lib/catalog";

const serviceInput = z.object({
  type: z.enum(schema.serviceTypeEnum.enumValues),
  name: reqText("Nhập tên tiếng Anh", 120),
  nameVi: reqText("Nhập tên tiếng Việt", 120),
  nameKo: optText(120),
  duration: optText(60),
  durationVi: optText(60),
  durationKo: optText(60),
  description: optText(500),
  descriptionVi: optText(500),
  descriptionKo: optText(500),
  image: optText(160),
  // "" = automatic (built-in itinerary, else a day tour)
  days: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .pipe(z.number().int().min(1).max(30).nullable()),
  price: optMoney,
  active: checkbox,
  featured: checkbox,
  sortOrder: z.coerce.number().int().min(0).max(9999),
}).transform((value) => ({ ...value, featured: value.type === "tour" && value.featured }));
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang")
  .max(40);

export async function saveService(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("services");
  if (!auth.user) return { message: auth.error };
  const parsed = serviceInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  const existingId = String(form.get("id") ?? "");
  let id = existingId;
  if (existingId) {
    const updated = await db.update(schema.services).set(parsed.data).where(eq(schema.services.id, existingId)).returning({ id: schema.services.id });
    if (!updated.length) return { message: "Dịch vụ không tồn tại." };
  } else {
    const s = slug.safeParse(form.get("slug") ?? "");
    if (!s.success) return { errors: { slug: s.error.issues[0].message } };
    id = s.data;
    const [{ n }] = await db.select({ n: count() }).from(schema.services).where(eq(schema.services.id, id));
    if (n) return { errors: { slug: "Mã này đã được dùng" } };
    await db.insert(schema.services).values({ id, ...parsed.data });
  }
  updateTag(CATALOG_TAG); // public site shows the change immediately
  await audit(auth.user.id, existingId ? "update" : "create", "service", id, parsed.data);
  redirect(`/admin/services/${id}?saved=1`);
}

export async function deleteService(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("services");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  const [{ n }] = await db.select({ n: count() }).from(schema.bookings).where(eq(schema.bookings.serviceId, id));
  if (n) return { message: `Dịch vụ đã có ${n} booking. Hãy bỏ chọn “Hiển thị trên website” để ẩn thay vì xóa.` };
  await db.delete(schema.services).where(eq(schema.services.id, id));
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, "delete", "service", id);
  redirect("/admin/services?deleted=1");
}

const dayInput = z.object({
  title: reqText("Nhập tiêu đề EN", 120),
  titleVi: reqText("Nhập tiêu đề VI", 120),
  details: reqText("Nhập chi tiết EN", 1000),
  detailsVi: reqText("Nhập chi tiết VI", 1000),
  titleKo: z.string().trim().max(120).nullish().transform((v) => v || null),
  detailsKo: z.string().trim().max(1000).nullish().transform((v) => v || null),
  // the editor sends null for "default image"
  image: z
    .string()
    .trim()
    .max(160)
    .nullish()
    .transform((v) => v || null),
});

/** Replace a service's whole itinerary (the editor always sends the full ordered list). */
export async function saveItinerary(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("services");
  if (!auth.user) return { message: auth.error };
  const serviceId = String(form.get("serviceId") ?? "");
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("days") ?? "[]"));
  } catch {
    return { message: "Dữ liệu lịch trình không hợp lệ." };
  }
  const parsed = z.array(dayInput).max(30, "Tối đa 30 ngày").safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const day = typeof issue.path[0] === "number" ? `Ngày ${issue.path[0] + 1}: ` : "";
    return { message: day + issue.message };
  }
  await db.transaction(async (tx) => {
    await tx.delete(schema.itineraryDays).where(eq(schema.itineraryDays.serviceId, serviceId));
    if (parsed.data.length)
      await tx.insert(schema.itineraryDays).values(parsed.data.map((d, i) => ({ ...d, serviceId, dayNumber: i + 1 })));
  });
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, "itinerary", "service", serviceId, { days: parsed.data.length });
  refresh();
  return { ok: true, message: `Đã lưu lịch trình ${parsed.data.length} ngày.` };
}

/** One-click switches on the tour board: "featured" (Best selling on the home page) and "active" (shown on the site). */
export async function setServiceFlag(id: string, flag: "featured" | "active", value: boolean): Promise<ActionState> {
  const auth = await guard("services");
  if (!auth.user) return { message: auth.error };
  if (flag !== "featured" && flag !== "active") return { message: "Thao tác không hợp lệ." };
  const [service] = await db.select({ type: schema.services.type }).from(schema.services).where(eq(schema.services.id, id));
  if (!service) return { message: "Tour không tồn tại." };
  if (flag === "featured" && value && service.type !== "tour") return { message: "Chỉ tour mới đặt nổi bật được." };
  await db
    .update(schema.services)
    .set(flag === "featured" ? { featured: value } : { active: value })
    .where(eq(schema.services.id, id));
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, "update", "service", id, { [flag]: value });
  refresh();
  return { ok: true };
}

/** Delete from the board (no redirect). Tours that already have bookings are kept: hide them instead. */
export async function removeService(id: string): Promise<ActionState> {
  const auth = await guard("services");
  if (!auth.user) return { message: auth.error };
  const [{ n }] = await db.select({ n: count() }).from(schema.bookings).where(eq(schema.bookings.serviceId, id));
  if (n) return { message: `Tour đã có ${n} lượt đăng ký nên không xóa được. Hãy bấm “Ẩn” để gỡ khỏi website.` };
  const deleted = await db.delete(schema.services).where(eq(schema.services.id, id)).returning({ id: schema.services.id });
  if (!deleted.length) return { message: "Tour không tồn tại." };
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, "delete", "service", id);
  refresh();
  return { ok: true, message: "Đã xóa tour." };
}
