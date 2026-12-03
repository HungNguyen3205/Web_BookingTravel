/** Apply pending migrations from ./drizzle — works for PGlite (local) and PostgreSQL (VPS). */
import { db } from "../src/db";

const folder = { migrationsFolder: "./drizzle" };

if (process.env.DATABASE_URL) {
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  await migrate(db, folder);
} else {
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await migrate(db as any, folder);
}
console.log("✓ Migrations applied");
process.exit(0);
