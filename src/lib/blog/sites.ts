import { and, asc, eq, inArray } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db, schema } from "@/db";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { BlogError, isSystemAdmin, need, notFound, orgAccess, type Access, type StudioUser } from "./access";
import { cleanBrand, defaultBrand, homeBrand } from "./brand";
import type { BrandSettings } from "./types";
import { checkWebhookUrl } from "./webhooks";

/** Customers, websites, brand settings, members. */
export async function getBrand(siteId: string): Promise<BrandSettings> {
  const [row] = await db.select({ s: schema.brandSettings.settings }).from(schema.brandSettings).where(eq(schema.brandSettings.siteId, siteId));
  if (row) return cleanBrand(row.s);
  const [site] = await db.select({ home: schema.sites.isHome }).from(schema.sites).where(eq(schema.sites.id, siteId));
  return site?.home ? homeBrand : defaultBrand;
}

const siteInput = z
  .object({
    name: z.string().trim().min(1).max(120),
    baseUrl: z.string().trim().max(200).refine((v) => !v || /^https?:\/\/[\w.-]+(:\d+)?$/.test(v.replace(/\/$/, "")), "Tên miền cần dạng https://ten-mien.com"),
    articlePath: z.string().trim().max(200).regex(/^\/[\w\-./{}]*\{slug\}[\w\-./]*$/, "Đường dẫn bài cần bắt đầu bằng / và chứa {slug}"),
    categories: z.array(z.string().trim().max(80)).max(50),
    webhookUrl: z.string().trim().max(500).nullable(),
    brand: z.unknown(),
  })
  .partial();
const parse = <T extends z.ZodType>(schema: T, input: unknown): z.output<T> => {
  const p = schema.safeParse(input);
  if (!p.success) throw new BlogError(422, "invalid", p.error.issues[0].code === "custom" || p.error.issues[0].code === "invalid_format" ? p.error.issues[0].message : `Thông tin chưa hợp lệ ở ô “${p.error.issues[0].path.join(".")}”.`);
  return p.data;
};

export async function updateSite(access: Access, input: unknown) {
  need(access, "manage");
  const { brand, webhookUrl, ...rest } = parse(siteInput, input);
  const set: Partial<typeof schema.sites.$inferInsert> = { ...rest };
  if (rest.baseUrl !== undefined) set.baseUrl = rest.baseUrl.replace(/\/$/, "");
  if (rest.categories) set.categories = [...new Set(rest.categories.filter(Boolean))];
  if (webhookUrl !== undefined) {
    set.webhookUrl = webhookUrl ? await checkWebhookUrl(webhookUrl) : null;
    if (webhookUrl && !access.site.webhookSecret) set.webhookSecret = `whsec_${randomBytes(24).toString("base64url")}`;
  }
  if (Object.keys(set).length) await db.update(schema.sites).set(set).where(eq(schema.sites.id, access.site.id));
  if (brand !== undefined) {
    const settings = cleanBrand(brand);
    await db.insert(schema.brandSettings).values({ siteId: access.site.id, settings }).onConflictDoUpdate({ target: schema.brandSettings.siteId, set: { settings, updatedAt: new Date() } });
  }
}

export async function createOrg(user: StudioUser, name: string) {
  if (!isSystemAdmin(user)) throw new BlogError(403, "forbidden", "Chỉ quản trị hệ thống được thêm khách hàng.");
  const [row] = await db.insert(schema.organizations).values({ name: parse(z.string().trim().min(1).max(120), name) }).returning();
  return row;
}
export async function createSite(user: StudioUser, orgId: string, input: unknown) {
  await orgAccess(user, orgId);
  const { name, baseUrl } = parse(z.object({ name: siteInput.shape.name.unwrap(), baseUrl: siteInput.shape.baseUrl }), input);
  const [row] = await db.insert(schema.sites).values({ organizationId: orgId, name, baseUrl: (baseUrl ?? "").replace(/\/$/, "") }).returning();
  return row;
}

/* ---------- members ---------- */
export async function orgMembers(user: StudioUser, orgId: string) {
  await orgAccess(user, orgId);
  const { memberships: m, users: u, siteRoles, sites } = schema;
  const [people, roles, siteList] = await Promise.all([
    db.select({ userId: u.id, username: u.username, fullName: u.fullName, active: u.active, role: m.role }).from(m).innerJoin(u, eq(u.id, m.userId)).where(eq(m.organizationId, orgId)).orderBy(asc(u.username)),
    db.select({ userId: siteRoles.userId, siteId: siteRoles.siteId, role: siteRoles.role }).from(siteRoles).innerJoin(sites, eq(sites.id, siteRoles.siteId)).where(eq(sites.organizationId, orgId)),
    db.select({ id: sites.id, name: sites.name, baseUrl: sites.baseUrl }).from(sites).where(eq(sites.organizationId, orgId)).orderBy(asc(sites.name)),
  ]);
  return { sites: siteList, members: people.map((p) => ({ ...p, siteRoles: Object.fromEntries(roles.filter((x) => x.userId === p.userId).map((x) => [x.siteId, x.role])) })) };
}

const memberInput = z.object({
  username: z.string().trim().min(3).max(60).regex(/^[\w.@-]+$/, "Tên đăng nhập chỉ gồm chữ không dấu, số và . _ - @"),
  fullName: z.string().trim().max(100).optional(),
  password: z.string().max(200).optional(),
  role: z.enum(["owner", "member"]),
  siteRoles: z.record(z.string(), z.enum(["writer", "publisher", ""])).default({}),
});
/** Add a person, or change the rights of one already here. New people get a "blog" account that opens nothing else of the admin. */
export async function saveMember(user: StudioUser, orgId: string, input: unknown) {
  await orgAccess(user, orgId);
  const data = parse(memberInput, input);
  const { memberships: m, users: u, siteRoles, sites } = schema;
  await db.transaction(async (tx) => {
    let [person] = await tx.select({ id: u.id }).from(u).where(eq(u.username, data.username));
    if (person) {
      const [here] = await tx.select({ id: m.id }).from(m).where(and(eq(m.organizationId, orgId), eq(m.userId, person.id)));
      if (!here && !isSystemAdmin(user)) throw new BlogError(409, "username_taken", "Tên đăng nhập này đã có người dùng. Chọn tên khác, hoặc nhờ quản trị hệ thống thêm giúp.");
      if (person.id === user.id && data.role !== "owner" && !isSystemAdmin(user)) throw new BlogError(409, "self", "Bạn không thể tự hạ quyền của mình.");
    } else {
      if ((data.password ?? "").length < MIN_PASSWORD_LENGTH) throw new BlogError(422, "weak_password", `Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`);
      [person] = await tx.insert(u).values({ username: data.username, fullName: data.fullName || null, passwordHash: hashPassword(data.password!), role: "blog" }).returning({ id: u.id });
    }
    await tx.insert(m).values({ organizationId: orgId, userId: person.id, role: data.role }).onConflictDoUpdate({ target: [m.organizationId, m.userId], set: { role: data.role } });
    const own = (await tx.select({ id: sites.id }).from(sites).where(eq(sites.organizationId, orgId))).map((s) => s.id);
    if (own.length) await tx.delete(siteRoles).where(and(eq(siteRoles.userId, person.id), inArray(siteRoles.siteId, own)));
    const roles = Object.entries(data.siteRoles).flatMap(([siteId, role]) => (role && own.includes(siteId) ? [{ siteId, userId: person.id, role }] : []));
    if (roles.length) await tx.insert(siteRoles).values(roles);
  });
}
export async function removeMember(user: StudioUser, orgId: string, userId: string) {
  await orgAccess(user, orgId);
  if (userId === user.id && !isSystemAdmin(user)) throw new BlogError(409, "self", "Bạn không thể tự gỡ chính mình.");
  const { memberships: m, siteRoles, sites } = schema;
  await db.transaction(async (tx) => {
    const gone = await tx.delete(m).where(and(eq(m.organizationId, orgId), eq(m.userId, userId))).returning({ id: m.id });
    if (!gone.length) throw notFound("Không tìm thấy thành viên.");
    const own = tx.select({ id: sites.id }).from(sites).where(eq(sites.organizationId, orgId));
    await tx.delete(siteRoles).where(and(eq(siteRoles.userId, userId), inArray(siteRoles.siteId, own)));
  });
}
