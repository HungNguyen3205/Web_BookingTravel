/**
 * Fill an empty database with the default catalog, site settings and (optionally) a first admin.
 * Safe to run repeatedly: it only inserts into tables that are still empty.
 *
 *   ADMIN_USER=admin ADMIN_PASSWORD='at-least-12-chars' npm run db:seed
 */
import { count } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db, schema } from "../src/db";
import { defaultItinerary, defaultServices, defaultSettings } from "../src/db/seed-data";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password";

const isEmpty = async (table: PgTable) => (await db.select({ n: count() }).from(table))[0].n === 0;

if (await isEmpty(schema.siteSettings)) {
  await db.insert(schema.siteSettings).values(defaultSettings);
  console.log("✓ site settings");
}
if (await isEmpty(schema.services)) {
  await db.insert(schema.services).values(defaultServices);
  console.log(`✓ ${defaultServices.length} services`);
}
if (await isEmpty(schema.itineraryDays)) {
  await db.insert(schema.itineraryDays).values(defaultItinerary);
  console.log(`✓ ${defaultItinerary.length} itinerary days`);
}
if (await isEmpty(schema.users)) {
  const password = process.env.ADMIN_PASSWORD;
  if (password && password.length >= MIN_PASSWORD_LENGTH) {
    await db.insert(schema.users).values({
      username: process.env.ADMIN_USER || "admin",
      passwordHash: hashPassword(password),
      role: "admin",
    });
    console.log("✓ first admin account");
  } else {
    console.log(`! No users yet — set ADMIN_PASSWORD (≥${MIN_PASSWORD_LENGTH} chars) to create the first admin.`);
  }
}
console.log("Seed done");
process.exit(0);
