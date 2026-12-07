import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

const { bookings } = schema;

/** New (unhandled) requests: how many, and the latest few — for the sidebar badge and the live toast. */
export async function requestPulse() {
  const [[{ n }], latest] = await Promise.all([
    db.select({ n: count() }).from(bookings).where(eq(bookings.status, "new")),
    db
      .select({ id: bookings.id, name: bookings.customerName, service: bookings.serviceName, source: bookings.source, createdAt: bookings.createdAt })
      .from(bookings)
      .where(eq(bookings.status, "new"))
      .orderBy(desc(bookings.createdAt))
      .limit(5),
  ]);
  return { count: Number(n), latest: latest.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) };
}
export type RequestPulse = Awaited<ReturnType<typeof requestPulse>>;

export async function newRequestCount() {
  const [{ n }] = await db.select({ n: count() }).from(bookings).where(eq(bookings.status, "new"));
  return Number(n);
}
