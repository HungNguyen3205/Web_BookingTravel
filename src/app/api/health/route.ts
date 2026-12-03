import { count } from "drizzle-orm";
import { connection } from "next/server";
import { db, schema } from "@/db";

/** Liveness + database check for the VPS (uptime monitor / reverse proxy health check). */
export async function GET() {
  await connection();
  try {
    const [services] = await db.select({ n: count() }).from(schema.services);
    const [bookings] = await db.select({ n: count() }).from(schema.bookings);
    return Response.json(
      {
        ok: true,
        database: process.env.DATABASE_URL ? "postgresql" : "pglite",
        services: services.n,
        bookings: bookings.n,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("health check failed", error);
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
