"use server";

import { count, eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, optMoney, optText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";
import { CATALOG_TAG } from "@/lib/catalog";
import { slugify } from "@/lib/media-url";

const serviceInput = z.object({
  type: z.enum(schema.serviceTypeEnum.enumValues),
  // one name is enough: the other language falls back to it
  name: optText(120),
  nameVi: optText(120),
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
  joinTour: checkbox,
  sortOrder: z.coerce.number().int().min(0).max(9999),
})
  .refine((v) => v.name || v.nameVi, { message: "Nhập tên tour", path: ["nameVi"] })
  .transform((value) => ({
    ...value,
    name: value.name || "",
    nameVi: value.nameVi || "",
    featured: value.type === "tour" && value.featured,
    joinTour: value.type === "tour" && value.joinTour,
  }));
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
    const [before] = await db.select({ name: schema.services.name, nameVi: schema.services.nameVi, nameKo: schema.services.nameKo, duration: schema.services.duration, durationVi: schema.services.durationVi, durationKo: schema.services.durationKo, description: schema.services.description, descriptionVi: schema.services.descriptionVi, descriptionKo: schema.services.descriptionKo }).from(schema.services).where(eq(schema.services.id, existingId));
    if (before) {
      // Legacy rows may contain a copy of VI in EN/KO; make those empty so Gemini can translate them.
      if (before.name && before.name === before.nameVi && parsed.data.name === before.name) parsed.data.name = "";
      if (before.nameKo && before.nameKo === before.nameVi && parsed.data.nameKo === before.nameKo) parsed.data.nameKo = null;
      if (before.duration && before.duration === before.durationVi && parsed.data.duration === before.duration) parsed.data.duration = null;
      if (before.durationKo && before.durationKo === before.durationVi && parsed.data.durationKo === before.durationKo) parsed.data.durationKo = null;
      if (before.description && before.description === before.descriptionVi && parsed.data.description === before.description) parsed.data.description = null;
      if (before.descriptionKo && before.descriptionKo === before.descriptionVi && parsed.data.descriptionKo === before.descriptionKo) parsed.data.descriptionKo = null;
    }
    const updated = await db.update(schema.services).set(parsed.data).where(eq(schema.services.id, existingId)).returning({ id: schema.services.id });
    if (!updated.length) return { message: "Dịch vụ không tồn tại." };
  } else {
    const typed = String(form.get("slug") ?? "").trim();
    if (typed) {
      const s = slug.safeParse(typed);
      if (!s.success) return { errors: { slug: s.error.issues[0].message } };
      id = s.data;
      const [{ n }] = await db.select({ n: count() }).from(schema.services).where(eq(schema.services.id, id));
      if (n) return { errors: { slug: "Mã này đã được dùng" } };
    } else {
      // no code typed: make one from the name, numbered if taken
      const base = slugify(parsed.data.name || parsed.data.nameVi).slice(0, 36).replace(/-+$/, "") || "tour";
      id = base;
      for (let i = 2; ; i++) {
        const [{ n }] = await db.select({ n: count() }).from(schema.services).where(eq(schema.services.id, id));
        if (!n) break;
        id = `${base}-${i}`;
      }
    }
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

const dayText = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || "");
// one language is enough for a day: the other falls back to it
const dayInput = z.object({
  title: dayText(120),
  titleVi: dayText(120),
  details: dayText(1000),
  detailsVi: dayText(1000),
  titleKo: z.string().trim().max(120).nullish().transform((v) => v || null),
  detailsKo: z.string().trim().max(1000).nullish().transform((v) => v || null),
  // the editor sends null for "default image"
  image: z
    .string()
    .trim()
    .max(160)
    .nullish()
    .transform((v) => v || null),
})
  .refine((d) => d.title || d.titleVi, { message: "Nhập tiêu đề" })
  .transform((d) => ({ ...d,
    title: d.title === d.titleVi ? "" : d.title,
    details: d.details === d.detailsVi ? "" : d.details,
    titleKo: d.titleKo === d.titleVi ? null : d.titleKo,
    detailsKo: d.detailsKo === d.detailsVi ? null : d.detailsKo,
  }));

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

/**
 * One-click switches on the tour board: "featured" (Best selling on the home page), "joinTour" (also sold as a join-in
 * daily tour, "tour ghép") and "active" (shown on the site).
 */
export async function setServiceFlag(id: string, flag: "featured" | "joinTour" | "active", value: boolean): Promise<ActionState> {
  const auth = await guard("services");
  if (!auth.user) return { message: auth.error };
  if (flag !== "featured" && flag !== "joinTour" && flag !== "active") return { message: "Thao tác không hợp lệ." };
  const [service] = await db.select({ type: schema.services.type }).from(schema.services).where(eq(schema.services.id, id));
  if (!service) return { message: "Tour không tồn tại." };
  if (flag === "featured" && value && service.type !== "tour") return { message: "Chỉ tour mới đặt nổi bật được." };
  if (flag === "joinTour" && value && service.type !== "tour") return { message: "Chỉ tour mới bật tour ghép được." };
  await db
    .update(schema.services)
    .set({ [flag]: value })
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

const programText = z.object({
  tagline: z.string().trim().max(200).optional().default(""),
  schedule: z.array(z.object({ time: z.string().trim().max(40), text: z.string().trim().min(1).max(2000) })).max(40),
  included: z.array(z.string().trim().min(1).max(300)).max(40),
  activities: z.array(z.string().trim().min(1).max(600)).max(40),
  notIncluded: z.string().trim().max(1000),
  children: z.array(z.string().trim().min(1).max(300)).max(10),
});
const mediaPath = z.string().regex(/^\/media\/[0-9a-f]{16}\/[\w.-]+$/, "Ảnh không hợp lệ");
const programInput = z.object({
  minGuests: z.number().int().min(1).max(50).nullable().optional(),
  en: programText.nullable().optional(),
  vi: programText.nullable().optional(),
  ko: programText.nullable().optional(),
  flyers: z.object({ en: mediaPath.nullable().optional(), vi: mediaPath.nullable().optional() }).optional(),
  photos: z.array(mediaPath).max(40).optional(),
});

/** Admin → Tour → "Chương trình tour": hour-by-hour programme, included / not included, children, photos. */
export async function saveProgram(serviceId: string, program: unknown): Promise<ActionState> {
  const auth = await guard("services");
  if (!auth.user) return { message: auth.error };
  const parsed = programInput.safeParse(program);
  if (!parsed.success) return { message: `Dữ liệu chưa hợp lệ: ${parsed.error.issues[0]?.message ?? ""}` };
  const data = parsed.data;
  if (data.vi && data.en && JSON.stringify(data.en) === JSON.stringify(data.vi)) data.en = null;
  if (data.vi && data.ko && JSON.stringify(data.ko) === JSON.stringify(data.vi)) data.ko = null;
  const empty = (p?: { schedule: unknown[] } | null) => !p || p.schedule.length === 0;
  const value = empty(data.en) && empty(data.vi) && empty(data.ko) && !data.photos?.length && !data.flyers?.en && !data.flyers?.vi ? null : data;
  const done = await db.update(schema.services).set({ program: value }).where(eq(schema.services.id, serviceId)).returning({ id: schema.services.id });
  if (!done.length) return { message: "Tour không tồn tại." };
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, "program", "service", serviceId, { steps: data.vi?.schedule.length ?? data.en?.schedule.length ?? 0 });
  refresh();
  return { ok: true, message: value ? "Đã lưu chương trình tour — website đã cập nhật." : "Đã xoá chương trình tour." };
}
