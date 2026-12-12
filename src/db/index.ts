import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { acquireDirLock } from "./dir-lock";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Database connection.
 *
 * - Production (VPS): set DATABASE_URL=postgres://user:pass@host:5432/dbname → real PostgreSQL.
 * - Local development: leave DATABASE_URL empty → embedded PGlite (real Postgres compiled to WASM),
 *   stored in PGLITE_DIR (default ./data/pglite). No install needed.
 *
 * Both drivers speak the same Postgres dialect and share the same schema and migrations.
 * PGlite accepts a single connection, so stop `npm run dev` before running db scripts against it.
 */
export type Database = PostgresJsDatabase<typeof schema>;

function connect(): Database {
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = postgres(url, { max: Number(process.env.DATABASE_POOL_MAX ?? 10) });
    globalForDb.__close = () => client.end();
    return drizzlePostgres(client, { schema });
  }
  const dir = process.env.PGLITE_DIR ?? "./data/pglite";
  mkdirSync(dirname(dir), { recursive: true });
  // Only one process may have the directory open: a second one would overwrite the first one's WAL and checkpoint.
  // Not during `next build`: its page workers each open the directory, and deploy.sh points the build at a throwaway copy.
  const release = process.env.NEXT_PHASE === "phase-production-build" ? () => {} : acquireDirLock(dir);
  const client = new PGlite(dir);
  globalForDb.__close = () => client.close().finally(release);
  // Same query-builder API; the cast keeps one Database type across both drivers.
  return drizzlePglite(client, { schema }) as unknown as Database;
}

/**
 * One connection per process, opened lazily on the first query.
 * - Lazy: `next build` imports this module in several worker processes to prerender pages; opening
 *   PGlite at import time made them fight over the same data directory and crash.
 * - Global: survives hot reloads and is shared by every server bundle (pages, actions, route handlers).
 */
const globalForDb = globalThis as unknown as { __db?: Database; __close?: () => Promise<void> };
const instance = () => (globalForDb.__db ??= connect());

export const db = new Proxy({} as Database, {
  get(_, prop) {
    const real = instance();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

/**
 * Close the connection — scripts (migrate, seed…) MUST await this before process.exit().
 * Exiting with PGlite still open leaves its data directory half-written. On 2026-12-12 the live database lost
 * every checkpoint (two processes writing to it, or one killed mid-write) and had to be restored from a backup.
 */
export async function closeDb() {
  const close = globalForDb.__close;
  globalForDb.__close = undefined;
  globalForDb.__db = undefined;
  if (close) await close();
}

export { schema };
