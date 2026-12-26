/** A throw-away PGlite database with two customers, for the Blog Studio tests. Import this file before anything that reads the database. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { png } from "./png";

const dir = mkdtempSync(join(tmpdir(), "blog-studio-"));
process.env.PGLITE_DIR = join(dir, "db");
process.env.BLOG_MEDIA_DIR = join(dir, "media");
process.env.BLOG_WEBHOOK_ALLOW_LOCAL = "true";
delete process.env.DATABASE_URL;
delete process.env.BLOG_STORAGE;
for (const k of ["GEMINI_API_KEY", "BLOG_AI_PROVIDER", "BLOG_AI_KEY"]) delete process.env[k];

export async function setup() {
  const { db, schema } = await import("../../src/db");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await migrate(db as any, { migrationsFolder: "./drizzle" });
  const user = async (id: string, role: "admin" | "blog" | "marketing" | "sales") => {
    await db.insert(schema.users).values({ id, username: id, passwordHash: "x", role });
    return { id, username: id, fullName: null, role };
  };
  await db.insert(schema.organizations).values([{ id: "org-a", name: "Khách A" }, { id: "org-b", name: "Khách B" }]);
  await db.insert(schema.sites).values([
    { id: "site-a", organizationId: "org-a", name: "Site A", baseUrl: "https://a.example" },
    { id: "site-a2", organizationId: "org-a", name: "Site A2", baseUrl: "https://a2.example" },
    { id: "site-b", organizationId: "org-b", name: "Site B", baseUrl: "https://b.example" },
  ]);
  const users = {
    admin: await user("sys", "admin"),
    ownerA: await user("owner-a", "blog"),
    writerA: await user("writer-a", "blog"),
    ownerB: await user("owner-b", "blog"),
    staff: await user("staff", "marketing"),
    outsider: await user("sales", "sales"),
  };
  await db.insert(schema.memberships).values([
    { organizationId: "org-a", userId: "owner-a", role: "owner" },
    { organizationId: "org-a", userId: "writer-a", role: "member" },
    { organizationId: "org-b", userId: "owner-b", role: "owner" },
  ]);
  await db.insert(schema.siteRoles).values({ siteId: "site-a", userId: "writer-a", role: "writer" });

  const { handleStudio } = await import("../../src/lib/blog/studio-api");
  const { handleV1 } = await import("../../src/lib/blog/public-api");
  const changes: { site: string; delivery: string | null }[] = [];
  const hooks = { changed: (site: { id: string }, delivery: string | null) => void changes.push({ site: site.id, delivery }) };
  type Reply = { status: number; data: any; headers: Headers }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const read = async (res: Response): Promise<Reply> => {
    const raw = await res.text();
    let data: unknown = raw;
    try {
      data = JSON.parse(raw);
    } catch {
      // html or empty
    }
    return { status: res.status, data, headers: res.headers };
  };
  const init = (method: string, body: unknown, headers: Record<string, string> = {}): RequestInit =>
    body instanceof FormData ? { method, body, headers } : { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
  const segments = (path: string) => path.split("?")[0].split("/").filter(Boolean);
  return {
    db,
    schema,
    users,
    changes,
    /** a call as the studio's screens make it */
    api: async (user: (typeof users)[keyof typeof users] | null, method: string, path: string, body?: unknown) =>
      read(await handleStudio(new Request(`http://studio.test/api/admin/blog/${path}`, init(method, body)), segments(path), user, hooks)),
    /** a call as a customer's website makes it */
    v1: async (key: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
      read(await handleV1(new Request(`http://studio.test/api/v1/${path}`, init(method, body, { authorization: `Bearer ${key}`, ...headers })), segments(path), "http://studio.test", hooks)),
    close: async () => {
      const { closeDb } = await import("../../src/db");
      await closeDb();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export async function imageForm(color: string, name = `${color}.png`) {
  const form = new FormData();
  form.set("file", new File([new Uint8Array(await png(color))], name, { type: "image/png" }));
  return form;
}
export const P = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
export const F = (assetId: string | null, caption = "") => ({ type: "figure", attrs: { assetId, caption, alt: caption } });
export const D = (...content: unknown[]) => ({ type: "doc", content });
/** "A X B Y C": the order of the document's blocks, photos by caption */
export const order = (doc: { content: { type: string; attrs?: Record<string, unknown>; content?: { text?: string }[] }[] }) =>
  doc.content.map((n) => (n.type === "figure" ? n.attrs!.caption : (n.content ?? []).map((t) => t.text ?? "").join(""))).join(" ").trim();
