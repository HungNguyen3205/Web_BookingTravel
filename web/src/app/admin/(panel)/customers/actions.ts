"use server";

import { count, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { guard, optText, reqText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit } from "@/lib/auth/dal";

const customerInput = z.object({
  name: reqText("Nhập tên khách", 120),
  contact: optText(160),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => v || null)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email không hợp lệ"),
  phone: optText(40),
  nationality: optText(100),
  language: optText(60),
  source: optText(60),
  notes: optText(4000),
});

export async function saveCustomer(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("customers");
  if (!auth.user) return { message: auth.error };
  const parsed = customerInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  const id = String(form.get("id") ?? "");
  let savedId = id;
  if (id) {
    const updated = await db.update(schema.customers).set(parsed.data).where(eq(schema.customers.id, id)).returning({ id: schema.customers.id });
    if (!updated.length) return { message: "Khách hàng không tồn tại." };
  } else {
    [{ id: savedId }] = await db.insert(schema.customers).values(parsed.data).returning({ id: schema.customers.id });
  }
  await audit(auth.user.id, id ? "update" : "create", "customer", savedId, parsed.data);
  redirect(`/admin/customers/${savedId}?saved=1`);
}

export async function deleteCustomer(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("customers");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  const [{ n }] = await db.select({ n: count() }).from(schema.bookings).where(eq(schema.bookings.customerId, id));
  if (n) return { message: `Khách hàng có ${n} booking nên không thể xóa (để giữ lịch sử).` };
  await db.delete(schema.customers).where(eq(schema.customers.id, id));
  await audit(auth.user.id, "delete", "customer", id);
  redirect("/admin/customers?deleted=1");
}
