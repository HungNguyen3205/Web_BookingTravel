import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { can, type Role } from "@/lib/auth/permissions";
import type { Perm } from "./types";

/**
 * Who may do what, per website. Every studio request goes through this file: an id sent by the browser is only a wish,
 * and `siteAccess` turns it into an Access object after reading memberships from the database. No access → 404, so
 * nobody can even learn that another customer's article exists.
 */
export class BlogError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}
export const notFound = (what = "Không tìm thấy nội dung.") => new BlogError(404, "not_found", what);

export type StudioUser = { id: string; username: string; fullName: string | null; role: Role };
export type Site = typeof schema.sites.$inferSelect;
export type Access = { site: Site; perms: ReadonlySet<Perm>; userId: string | null; roleLabel: string };

const WRITER: Perm[] = ["read", "write", "media", "ai"];
const PUBLISHER: Perm[] = [...WRITER, "publish"];
const OWNER: Perm[] = [...PUBLISHER, "manage"];

export const isSystemAdmin = (user: StudioUser) => user.role === "admin";

/** Every website the user may open, with their rights on each. */
export async function accessList(user: StudioUser, onlySite?: string): Promise<(Access & { organization: string })[]> {
  const { sites, organizations, memberships, siteRoles } = schema;
  const rows = await db
    .select({ site: sites, organization: organizations.name, orgActive: organizations.active, member: memberships.role, role: siteRoles.role })
    .from(sites)
    .innerJoin(organizations, eq(organizations.id, sites.organizationId))
    .leftJoin(memberships, and(eq(memberships.organizationId, sites.organizationId), eq(memberships.userId, user.id)))
    .leftJoin(siteRoles, and(eq(siteRoles.siteId, sites.id), eq(siteRoles.userId, user.id)))
    .where(onlySite ? eq(sites.id, onlySite) : undefined)
    .orderBy(asc(organizations.name), asc(sites.name));
  return rows.flatMap((r) => {
    let perms: Perm[] | null = null;
    let roleLabel = "";
    if (isSystemAdmin(user)) [perms, roleLabel] = [OWNER, "Quản trị hệ thống"];
    else if (!r.orgActive || !r.site.active) return [];
    else if (r.member === "owner") [perms, roleLabel] = [OWNER, "Quản trị khách hàng"];
    // a site role counts only while the person still belongs to that customer
    else if (r.member && r.role === "publisher") [perms, roleLabel] = [PUBLISHER, "Người duyệt & xuất bản"];
    else if (r.member && r.role === "writer") [perms, roleLabel] = [WRITER, "Người viết"];
    // staff who already manage this website's content in the admin
    else if (r.site.isHome && can(user.role, "content")) [perms, roleLabel] = [PUBLISHER, "Người duyệt & xuất bản"];
    return perms ? [{ site: r.site, organization: r.organization, perms: new Set(perms), userId: user.id, roleLabel }] : [];
  });
}

export function need(access: Access, perm: Perm): Access {
  if (!access.perms.has(perm)) throw new BlogError(403, "forbidden", "Bạn không có quyền thực hiện thao tác này trên website này.");
  return access;
}

export async function siteAccess(user: StudioUser, siteId: string, perm: Perm = "read"): Promise<Access> {
  const [access] = await accessList(user, siteId);
  if (!access) throw notFound("Không tìm thấy website.");
  return need(access, perm);
}

/** Customers the user manages (system admin: all of them). */
export async function managedOrgs(user: StudioUser) {
  const { organizations, memberships } = schema;
  if (isSystemAdmin(user)) return db.select().from(organizations).orderBy(asc(organizations.name));
  const rows = await db
    .select({ org: organizations })
    .from(memberships)
    .innerJoin(organizations, eq(organizations.id, memberships.organizationId))
    .where(and(eq(memberships.userId, user.id), eq(memberships.role, "owner"), eq(organizations.active, true)))
    .orderBy(asc(organizations.name));
  return rows.map((r) => r.org);
}
export async function orgAccess(user: StudioUser, orgId: string) {
  const org = (await managedOrgs(user)).find((o) => o.id === orgId);
  if (!org) throw notFound("Không tìm thấy khách hàng.");
  return org;
}

/* ---------- API keys of a website ---------- */
export const SCOPES = {
  "content:read": "Đọc bài đã xuất bản",
  "articles:write": "Xem bản nháp, tạo / sửa bài, gửi duyệt",
  "media:write": "Tải ảnh lên",
  "articles:publish": "Xuất bản và gỡ bài",
} as const;
export type Scope = keyof typeof SCOPES;
const sha = (v: string) => createHash("sha256").update(v).digest("hex");

export async function createKey(access: Access, name: string, scopes: string[]) {
  need(access, "manage");
  const clean = (Object.keys(SCOPES) as Scope[]).filter((s) => scopes.includes(s));
  if (!name.trim() || !clean.length) throw new BlogError(422, "invalid", "Nhập tên khóa và chọn ít nhất một quyền.");
  const key = `dbs_${randomBytes(30).toString("base64url")}`;
  const [row] = await db
    .insert(schema.siteCredentials)
    .values({ siteId: access.site.id, name: name.trim().slice(0, 80), prefix: key.slice(0, 10), hash: sha(key), scopes: clean, createdBy: access.userId })
    .returning({ id: schema.siteCredentials.id });
  return { id: row.id, key }; // the only time the key is readable
}

export async function accessForKey(header: string | null): Promise<{ access: Access; scopes: Set<Scope>; keyId: string }> {
  const key = /^Bearer (dbs_[\w-]{20,80})$/.exec(header ?? "")?.[1];
  const denied = new BlogError(401, "unauthorized", "Khóa API không hợp lệ hoặc đã bị thu hồi.");
  if (!key) throw denied;
  const { siteCredentials: c, sites, organizations } = schema;
  const [row] = await db
    .select({ id: c.id, scopes: c.scopes, lastUsedAt: c.lastUsedAt, site: sites })
    .from(c)
    .innerJoin(sites, eq(sites.id, c.siteId))
    .innerJoin(organizations, eq(organizations.id, sites.organizationId))
    .where(and(eq(c.hash, sha(key)), isNull(c.revokedAt), eq(sites.active, true), eq(organizations.active, true)));
  if (!row) throw denied;
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 60_000) await db.update(c).set({ lastUsedAt: new Date() }).where(eq(c.id, row.id));
  const scopes = new Set(row.scopes as Scope[]);
  const perms = new Set<Perm>();
  if (scopes.has("articles:write")) perms.add("read").add("write");
  if (scopes.has("media:write")) perms.add("media");
  if (scopes.has("articles:publish")) perms.add("read").add("publish");
  return { access: { site: row.site, perms, userId: null, roleLabel: "API" }, scopes, keyId: row.id };
}

/** user id → name, for "last edited by". */
export async function userNames(ids: (string | null)[]) {
  const wanted = [...new Set(ids.filter((i): i is string => !!i))];
  if (!wanted.length) return new Map<string, string>();
  const u = schema.users;
  const rows = await db.select({ id: u.id, name: u.fullName, username: u.username }).from(u).where(inArray(u.id, wanted));
  return new Map(rows.map((r) => [r.id, r.name || r.username]));
}
