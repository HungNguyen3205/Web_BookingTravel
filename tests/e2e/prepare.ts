/** Fills a fresh database for the browser tests and prints what they need. Its own process, so PGlite is closed before the server opens it. */
import { randomBytes, createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { migrate } from "drizzle-orm/pglite/migrator";
import { closeDb, db, schema } from "../../src/db";
import { defaultSettings } from "../../src/db/seed-data";
import { createKey, siteAccess, type StudioUser } from "../../src/lib/blog/access";
import { uploadAsset } from "../../src/lib/blog/media";
import { png } from "../helpers/png";

const out = process.argv[2];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
await migrate(db as any, { migrationsFolder: "./drizzle" });
await db.insert(schema.siteSettings).values(defaultSettings);
await db.insert(schema.organizations).values([{ id: "org-a", name: "Khách A" }, { id: "org-b", name: "Khách B" }]);
await db.insert(schema.sites).values([
  { id: "site-a", organizationId: "org-a", name: "Site A", baseUrl: "http://localhost:4100", articlePath: "/bai-viet/{slug}", categories: ["Tin tức"] },
  { id: "site-b", organizationId: "org-b", name: "Site B", baseUrl: "https://b.example" },
]);
const sessions: Record<string, string> = {};
for (const [id, role] of [["owner-a", "blog"], ["writer-a", "blog"], ["owner-b", "blog"], ["boss", "admin"]] as const) {
  await db.insert(schema.users).values({ id, username: id, fullName: id, passwordHash: "x", role });
  const token = randomBytes(32).toString("base64url");
  await db.insert(schema.sessions).values({ id: createHash("sha256").update(token).digest("hex"), userId: id, expiresAt: new Date(Date.now() + 86_400_000) });
  sessions[id] = token;
}
await db.insert(schema.memberships).values([
  { organizationId: "org-a", userId: "owner-a", role: "owner" },
  { organizationId: "org-a", userId: "writer-a", role: "member" },
  { organizationId: "org-b", userId: "owner-b", role: "owner" },
]);
await db.insert(schema.siteRoles).values({ siteId: "site-a", userId: "writer-a", role: "writer" });
const owner: StudioUser = { id: "owner-a", username: "owner-a", fullName: null, role: "blog" };
const access = await siteAccess(owner, "site-a");
const library: string[] = [];
for (const [i, c] of ["#c0392b", "#27ae60", "#2980b9"].entries()) library.push((await uploadAsset(access, new Uint8Array(await png(c, 600, 400)), `thu-vien-${i + 1}.png`, `Ảnh thư viện ${i + 1}`)).id);
const { key } = await createKey(access, "e2e", ["content:read"]);
await db.insert(schema.posts).values(Array.from({ length: 8 }, (_, i) => ({ slug: `bai-cu-${i + 1}`, title: `Old post ${i + 1}`, titleVi: `Bài cũ ${i + 1}`, body: "Old body", bodyVi: "Nội dung cũ", published: true, publishedAt: new Date(2026, 0, i + 1) })));
writeFileSync(out, JSON.stringify({ sessions, library, key }));
await closeDb();
process.exit(0);
