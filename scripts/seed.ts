/**
 * Fill an empty database with the default catalog, site settings and (optionally) a first admin.
 * Safe to run repeatedly: existing records and admin edits are never overwritten.
 *
 *   ADMIN_USER=admin ADMIN_PASSWORD='at-least-12-chars' npm run db:seed
 */
import { count } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { closeDb, db, schema } from "../src/db";
import { defaultItinerary, defaultServices, defaultSettings } from "../src/db/seed-data";
import { seedGuides } from "../src/db/guide-seed";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password";

const isEmpty = async (table: PgTable) => (await db.select({ n: count() }).from(table))[0].n === 0;

if (await isEmpty(schema.siteSettings)) {
  await db.insert(schema.siteSettings).values(defaultSettings);
  console.log("✓ site settings");
}
const added = await db.insert(schema.services).values(defaultServices).onConflictDoNothing().returning({ id: schema.services.id });
console.log(`✓ ${defaultServices.length} default services checked`);
// Seed routes only for newly inserted services; a later seed must not restore stops an admin removed.
const addedIds = new Set(added.map((service) => service.id));
const newItinerary = defaultItinerary.filter((day) => addedIds.has(day.serviceId));
if (newItinerary.length) await db.insert(schema.itineraryDays).values(newItinerary).onConflictDoNothing();
console.log(`✓ ${newItinerary.length} new itinerary days / stops`);
console.log(`✓ ${await seedGuides(db)} new destination guides (photos: npm run guides:images or the admin photo bundle)`);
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
// PGlite must be closed before exiting, or its data directory is left half-written
await closeDb();
process.exit(0);
