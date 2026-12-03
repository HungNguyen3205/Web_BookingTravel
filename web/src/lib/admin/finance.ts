import "server-only";
import { and, desc, eq, gte, lt, lte, notExists, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";

const { payments, bookings, expenses } = schema;

export const paymentMethods = { cash: "Tiền mặt", transfer: "Chuyển khoản", card: "Thẻ", wallet: "Ví điện tử", other: "Khác" } as const;
export const expenseCategories = ["Nhiên liệu", "Phí cầu đường / bến bãi", "Vé tham quan", "Lương / công tài xế", "Thuê xe đối tác", "Bảo dưỡng / sửa xe", "Marketing", "Văn phòng", "Khác"];

const VN_OFFSET = "+07:00";
export const isMonth = (v: unknown): v is string => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
export const currentMonth = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()).slice(0, 7);
export const shiftMonth = (m: string, n: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
/** Calendar month in Vietnam time → date strings and UTC instants. */
export function monthBounds(m: string) {
  const next = shiftMonth(m, 1);
  const lastDay = new Date(Date.parse(`${next}-01T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  return { first: `${m}-01`, last: lastDay, start: new Date(`${m}-01T00:00:00${VN_OFFSET}`), end: new Date(`${next}-01T00:00:00${VN_OFFSET}`) };
}

/**
 * Money in for a month = payments received that month (by payment date)
 * + bookings marked "paid" by hand with no payment records (legacy data), by travel date.
 */
export async function monthSummary(m: string) {
  const b = monthBounds(m);
  const [[vnd], [usd], [legacy], [spent]] = await Promise.all([
    db.select({ v: sum(payments.amount).mapWith(Number) }).from(payments).where(and(eq(payments.currency, "VND"), gte(payments.paidAt, b.start), lt(payments.paidAt, b.end))),
    db.select({ v: sum(payments.amount).mapWith(Number) }).from(payments).where(and(eq(payments.currency, "USD"), gte(payments.paidAt, b.start), lt(payments.paidAt, b.end))),
    db
      .select({ v: sum(bookings.amount).mapWith(Number) })
      .from(bookings)
      .where(
        and(
          eq(bookings.paymentStatus, "paid"),
          gte(bookings.travelDate, b.first),
          lte(bookings.travelDate, b.last),
          notExists(db.select({ x: sql`1` }).from(payments).where(eq(payments.bookingId, bookings.id))),
        ),
      ),
    db.select({ v: sum(expenses.amount).mapWith(Number) }).from(expenses).where(and(gte(expenses.spentOn, b.first), lte(expenses.spentOn, b.last))),
  ]);
  const collected = (vnd?.v ?? 0) + (legacy?.v ?? 0);
  const cost = spent?.v ?? 0;
  return { collected, collectedUsd: usd?.v ?? 0, cost, profit: collected - cost };
}

export async function monthExpenses(m: string) {
  const b = monthBounds(m);
  return db.select().from(expenses).where(and(gte(expenses.spentOn, b.first), lte(expenses.spentOn, b.last))).orderBy(desc(expenses.spentOn), desc(expenses.createdAt));
}

export async function monthPayments(m: string) {
  const b = monthBounds(m);
  return db
    .select({
      id: payments.id,
      amount: payments.amount,
      currency: payments.currency,
      method: payments.method,
      paidAt: payments.paidAt,
      note: payments.note,
      bookingId: payments.bookingId,
      customerName: bookings.customerName,
    })
    .from(payments)
    .innerJoin(bookings, eq(bookings.id, payments.bookingId))
    .where(and(gte(payments.paidAt, b.start), lt(payments.paidAt, b.end)))
    .orderBy(desc(payments.paidAt));
}

export async function bookingPayments(bookingId: string) {
  return db
    .select({ id: payments.id, amount: payments.amount, currency: payments.currency, method: payments.method, paidAt: payments.paidAt, note: payments.note, by: schema.users.username })
    .from(payments)
    .leftJoin(schema.users, eq(schema.users.id, payments.createdBy))
    .where(eq(payments.bookingId, bookingId))
    .orderBy(desc(payments.paidAt));
}

/** Derive a booking's payment status from its payment records (VND compared with the agreed price). */
export async function recomputePaymentStatus(bookingId: string) {
  const [[booking], rows] = await Promise.all([
    db.select({ amount: bookings.amount }).from(bookings).where(eq(bookings.id, bookingId)),
    db.select({ amount: payments.amount, currency: payments.currency }).from(payments).where(eq(payments.bookingId, bookingId)),
  ]);
  if (!booking) return;
  const vnd = rows.filter((r) => r.currency === "VND").reduce((s, r) => s + r.amount, 0);
  const anyForeign = rows.some((r) => r.currency !== "VND");
  const status = rows.length === 0 ? "unpaid" : booking.amount > 0 && vnd >= booking.amount ? "paid" : vnd > 0 || anyForeign ? "partial" : "unpaid";
  await db.update(bookings).set({ paymentStatus: status }).where(eq(bookings.id, bookingId));
}
