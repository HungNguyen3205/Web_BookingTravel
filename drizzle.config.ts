import { defineConfig } from "drizzle-kit";

// `npm run db:generate` only reads the schema, so no database connection is needed here.
// Migrations are applied by scripts/migrate.ts, which works with both PGlite and PostgreSQL.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  ...(process.env.DATABASE_URL ? { dbCredentials: { url: process.env.DATABASE_URL } } : {}),
});
