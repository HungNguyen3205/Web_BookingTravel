"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { guard, moneyInt, optText, reqDate, reqText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { paymentMethods, recomputePaymentStatus } from "@/lib/admin/finance";
import { audit } from "@/lib/auth/dal";

/* ---------- expenses ---------- */
const expenseInput = z.object({
  name: reqText("Nhập nội dung chi", 160),
  category: optText(80),
  bookingId: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .transform((v) => v || null),
  amount: moneyInt.refine((v) => v > 0, "Nhập số tiền"),
  spentOn: reqDate,
  notes: optText(2000),
});

export async function saveExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("expenses");
  if (!auth.user) return { message: auth.error };
  const parsed = expenseInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  if (parsed.data.bookingId) {
    const [b] = await db.select({ id: schema.bookings.id }).from(schema.bookings).where(eq(schema.bookings.id, parsed.data.bookingId));
    if (!b) return { errors: { bookingId: "Không tìm thấy booking này" } };
  }
  const id = String(form.get("id") ?? "");
  if (id) {
    const updated = await db.update(schema.expenses).set(parsed.data).where(eq(schema.expenses.id, id)).returning({ id: schema.expenses.id });
    if (!updated.length) return { message: "Khoản chi không tồn tại." };
  } else {
    await db.insert(schema.expenses).values(parsed.data);
  }
  await audit(auth.user.id, id ? "update" : "create", "expense", id || null, parsed.data);
  redirect(`/admin/finance?month=${parsed.data.spentOn.slice(0, 7)}&saved=1`);
}

export async function deleteExpense(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("expenses");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  const [gone] = await db.delete(schema.expenses).where(eq(schema.expenses.id, id)).returning({ spentOn: schema.expenses.spentOn });
  await audit(auth.user.id, "delete", "expense", id);
  redirect(`/admin/finance${gone ? `?month=${gone.spentOn.slice(0, 7)}` : ""}`);
}

/* ---------- payments (recorded against a booking) ---------- */
const paymentInput = z.object({
  bookingId: z.string().min(1),
  amount: moneyInt.refine((v) => v > 0, "Nhập số tiền"),
  currency: z.enum(schema.currencyEnum.enumValues),
  method: z.enum(Object.keys(paymentMethods) as [keyof typeof paymentMethods, ...(keyof typeof paymentMethods)[]]),
  paidOn: reqDate,
  note: optText(500),
});

export async function addPayment(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("expenses");
  if (!auth.user) return { message: auth.error };
  const parsed = paymentInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại khoản thu." };
  const { paidOn, ...data } = parsed.data;
  const [b] = await db.select({ id: schema.bookings.id }).from(schema.bookings).where(eq(schema.bookings.id, data.bookingId));
  if (!b) return { message: "Booking không tồn tại." };
  // midday Vietnam time, so the payment always falls on the chosen calendar day
  await db.insert(schema.payments).values({ ...data, paidAt: new Date(`${paidOn}T12:00:00+07:00`), createdBy: auth.user.id });
  await recomputePaymentStatus(data.bookingId);
  await audit(auth.user.id, "payment", "booking", data.bookingId, parsed.data);
  refresh();
  return { ok: true, message: "Đã ghi nhận khoản thu." };
}

export async function deletePayment(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("expenses");
  if (!auth.user) return { message: auth.error };
  const id = String(form.get("id") ?? "");
  const [gone] = await db.delete(schema.payments).where(eq(schema.payments.id, id)).returning();
  if (gone) {
    await recomputePaymentStatus(gone.bookingId);
    await audit(auth.user.id, "payment_delete", "booking", gone.bookingId, { amount: gone.amount, currency: gone.currency });
  }
  refresh();
  return { ok: true };
}
