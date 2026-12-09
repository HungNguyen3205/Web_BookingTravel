"use server";

import { and, eq, max } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, isUniqueViolation, optText, reqText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";
import { GUIDES_TAG } from "@/lib/guides";

const destinationInput = z.object({
  name: reqText("Nhập tên EN", 60),
  nameVi: reqText("Nhập tên VI", 60),
  nameKo: optText(60),
  tagline: reqText("Nhập câu giới thiệu EN", 160),
  taglineVi: reqText("Nhập câu giới thiệu VI", 160),
  taglineKo: optText(160),
  intro: reqText("Nhập đoạn mở đầu EN", 1200),
  introVi: reqText("Nhập đoạn mở đầu VI", 1200),
  introKo: optText(1200),
  distance: optText(100),
  distanceVi: optText(100),
  distanceKo: optText(100),
  artHasTitle: checkbox,
  active: checkbox,
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export async function saveDestination(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const parsed = destinationInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  const id = String(form.get("id") ?? "");
  const updated = await db.update(schema.destinations).set(parsed.data).where(eq(schema.destinations.id, id)).returning({ id: schema.destinations.id });
  if (!updated.length) return { message: "Điểm đến không tồn tại." };
  updateTag(GUIDES_TAG);
  await audit(auth.user.id, "update", "destination", id, parsed.data);
  return { ok: true, message: "Đã lưu điểm đến. Website đã cập nhật." };
}

const spotInput = z.object({
  name: reqText("Nhập tên EN", 120),
  nameVi: reqText("Nhập tên VI", 120),
  nameKo: optText(120),
  kicker: optText(120),
  kickerVi: optText(120),
  kickerKo: optText(120),
  body: reqText("Nhập mô tả EN", 1500),
  bodyVi: reqText("Nhập mô tả VI", 1500),
  bodyKo: optText(1500),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export async function saveSpot(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const parsed = spotInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  const id = Number(form.get("id"));
  try {
    const updated = await db.update(schema.destinationSpots).set(parsed.data).where(eq(schema.destinationSpots.id, id)).returning({ id: schema.destinationSpots.id });
    if (!updated.length) return { message: "Địa danh không tồn tại." };
  } catch (e) {
    if (isUniqueViolation(e)) return { errors: { sortOrder: "Thứ tự này đã có địa danh khác dùng" } };
    throw e;
  }
  updateTag(GUIDES_TAG);
  await audit(auth.user.id, "update", "destination_spot", String(id), parsed.data);
  return { ok: true, message: "Đã lưu địa danh." };
}

export async function addSpot(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const destinationId = String(form.get("id") ?? "");
  const [{ top }] = await db.select({ top: max(schema.destinationSpots.sortOrder) }).from(schema.destinationSpots).where(eq(schema.destinationSpots.destinationId, destinationId));
  const [spot] = await db
    .insert(schema.destinationSpots)
    .values({ destinationId, sortOrder: (top ?? 0) + 10, name: "New place", nameVi: "Địa danh mới", body: "Description", bodyVi: "Mô tả" })
    .returning({ id: schema.destinationSpots.id });
  updateTag(GUIDES_TAG);
  await audit(auth.user.id, "create", "destination_spot", String(spot.id));
  redirect(`/admin/destinations/${destinationId}#spot-${spot.id}`);
}

export async function deleteSpot(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("content");
  if (!auth.user) return { message: auth.error };
  const id = Number(form.get("id"));
  const [spot] = await db.delete(schema.destinationSpots).where(and(eq(schema.destinationSpots.id, id))).returning({ destinationId: schema.destinationSpots.destinationId });
  if (!spot) return { message: "Địa danh không tồn tại." };
  updateTag(GUIDES_TAG);
  await audit(auth.user.id, "delete", "destination_spot", String(id));
  redirect(`/admin/destinations/${spot.destinationId}?deleted=1`);
}
