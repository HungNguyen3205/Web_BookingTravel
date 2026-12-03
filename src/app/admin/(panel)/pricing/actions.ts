"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { guard, moneyInt, optText, reqText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";

const pricingInput = z
  .object({
    name: reqText("Nhập tên bảng giá", 120),
    serviceId: z
      .string()
      .optional()
      .transform((v) => v || null),
    route: optText(160),
    vehicleSeats: z
      .string()
      .optional()
      .transform((v) => (v ? Number(v) : null))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 2 && v <= 60), "Số chỗ không hợp lệ"),
    amount: moneyInt,
    currency: z.enum(schema.currencyEnum.enumValues),
    notes: optText(2000),
  })
  .refine((p) => p.serviceId || p.route, { message: "Chọn dịch vụ hoặc nhập tuyến", path: ["route"] });

export async function savePricing(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("pricing");
  if (!auth.user) return { message: auth.error };
  const parsed = pricingInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  const id = String(form.get("id") ?? "");
  if (id) {
    const updated = await db.update(schema.pricing).set(parsed.data).where(eq(schema.pricing.id, id)).returning({ id: schema.pricing.id });
    if (!updated.length) return { message: "Bảng giá không tồn tại." };
  } else {
    await db.insert(schema.pricing).values(parsed.data);
  }
  await audit(auth.user.id, id ? "update" : "create", "pricing", id || null, parsed.data);
  redirect("/admin/pricing?saved=1");
}

export async function deletePricing(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("pricing");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  await db.delete(schema.pricing).where(eq(schema.pricing.id, id));
  await audit(auth.user.id, "delete", "pricing", id);
  redirect("/admin/pricing?deleted=1");
}
