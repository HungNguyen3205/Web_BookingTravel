/**
 * Set (or reset) a user's password, creating the user as an admin if it does not exist.
 *   npm run user:password -- <username> [password]
 * Without a password, a strong random one is generated and printed once.
 * PGlite: stop `npm run dev` first (single connection).
 */
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { closeDb, db, schema } from "../src/db";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password";

const [username = "admin", given] = process.argv.slice(2);
const password = given ?? randomBytes(12).toString("base64url");
if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  process.exit(1);
}

const passwordHash = hashPassword(password);
const updated = await db
  .update(schema.users)
  .set({ passwordHash, active: true })
  .where(eq(schema.users.username, username))
  .returning({ id: schema.users.id });

if (updated.length) console.log(`✓ Password updated for "${username}"`);
else {
  await db.insert(schema.users).values({ username, passwordHash, role: "admin" });
  console.log(`✓ Created admin "${username}"`);
}
if (!given) console.log(`  Password: ${password}`);
// PGlite must be closed before exiting, or its data directory is left half-written
await closeDb();
process.exit(0);
