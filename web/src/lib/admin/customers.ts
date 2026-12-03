import "server-only";
import { count, desc, eq, ilike, max, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { customers, bookings } = schema;
export const CUSTOMER_PAGE_SIZE = 30;

export async function listCustomers(q: string | undefined, page: number) {
  const term = q?.trim();
  const where = term
    ? or(ilike(customers.name, `%${term}%`), ilike(customers.contact, `%${term}%`), ilike(customers.email, `%${term}%`), ilike(customers.phone, `%${term}%`), ilike(customers.nationality, `%${term}%`))
    : undefined;
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: customers.id,
        name: customers.name,
        contact: customers.contact,
        nationality: customers.nationality,
        source: customers.source,
        createdAt: customers.createdAt,
        bookings: count(bookings.id),
        spent: sql<number>`coalesce(sum(${bookings.amount}) filter (where ${bookings.status} <> 'cancelled'), 0)`.mapWith(Number),
        lastTrip: max(bookings.travelDate),
      })
      .from(customers)
      .leftJoin(bookings, eq(bookings.customerId, customers.id))
      .where(where)
      .groupBy(customers.id)
      .orderBy(sql`max(${bookings.travelDate}) desc nulls last`, desc(customers.createdAt))
      .limit(CUSTOMER_PAGE_SIZE)
      .offset((page - 1) * CUSTOMER_PAGE_SIZE),
    db.select({ total: count() }).from(customers).where(where),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / CUSTOMER_PAGE_SIZE)) };
}

export async function getCustomer(id: string) {
  const [row] = await db.select().from(customers).where(eq(customers.id, id));
  if (!row) return null;
  const trips = await db
    .select({ id: bookings.id, travelDate: bookings.travelDate, serviceName: bookings.serviceName, status: bookings.status, amount: bookings.amount, paymentStatus: bookings.paymentStatus })
    .from(bookings)
    .where(eq(bookings.customerId, id))
    .orderBy(desc(bookings.travelDate));
  return { ...row, trips };
}
