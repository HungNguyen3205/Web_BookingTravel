import { and, count, desc, eq, ilike, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { slugify } from "@/lib/media-url";
import { BlogError, need, notFound, siteAccess, userNames, type Access, type StudioUser } from "./access";
import { cleanDoc, emptyDoc, isBlank, mapAssets, reviewDoc, safeUrl, SCHEMA_VERSION, type DocNode } from "./doc";
import { articleAssetIds, assetView, siteAssets, syncPublicAssets } from "./media";
import { articleLocales, type ArticleData, type ArticleSeo, type ArticleStatus, type Perm } from "./types";
import { queueEvent } from "./webhooks";

/** Articles: one working copy with optimistic locking, a history of revisions, and a separate published snapshot. */
type Article = typeof schema.articles.$inferSelect;
const a = schema.articles;
const r = schema.articleRevisions;
const AUTO_REVISION_MS = 10 * 60_000;
export const MAX_DOC_BYTES = 3 * 1024 * 1024;

const words = (max: number) => z.string().max(max).transform((v) => v.replace(/\s+/g, " ").trim());
export const articleInput = z
  .object({
    title: words(200),
    slug: z.string().max(120),
    excerpt: words(500),
    coverAssetId: z.string().max(64).nullable(),
    contentJson: z.unknown(),
    category: words(80),
    tags: z.array(words(40)).max(20).transform((t) => [...new Set(t.filter(Boolean))]),
    author: words(100),
    seo: z.object({
      title: words(200).optional(),
      description: words(400).optional(),
      canonical: z.string().max(500).optional(),
      shareAssetId: z.string().max(64).nullish(),
      noindex: z.boolean().optional(),
    }),
  })
  .partial();
export type ArticleInput = z.input<typeof articleInput>;

const snapshot = (x: Article): ArticleData => ({
  title: x.title,
  slug: x.slug,
  excerpt: x.excerpt,
  coverAssetId: x.coverAssetId,
  contentJson: x.contentJson,
  schemaVersion: x.schemaVersion,
  category: x.category,
  tags: x.tags,
  author: x.author,
  seo: x.seo,
});

export async function articleFor(user: StudioUser, id: string, perm: Perm = "read") {
  const [article] = await db.select().from(a).where(eq(a.id, id));
  if (!article) throw notFound("Không tìm thấy bài viết.");
  const access = await siteAccess(user, article.siteId).catch(() => {
    throw notFound("Không tìm thấy bài viết."); // another customer's article looks exactly like a missing one
  });
  return { access: need(access, perm), article };
}
/** The same for an API key: only articles of the key's own website. */
export async function articleOfSite(access: Access, id: string, perm: Perm = "read") {
  need(access, perm);
  const [article] = await db.select().from(a).where(and(eq(a.id, id), eq(a.siteId, access.site.id)));
  if (!article) throw notFound("Không tìm thấy bài viết.");
  return article;
}

async function freeSlug(siteId: string, wanted: string, articleId?: string) {
  const taken = async (slug: string) => {
    const [row] = await db
      .select({ id: a.id })
      .from(a)
      .where(and(eq(a.siteId, siteId), or(eq(a.slug, slug), eq(a.publishedSlug, slug)), articleId ? ne(a.id, articleId) : undefined))
      .limit(1);
    return !!row;
  };
  if (!(await taken(wanted))) return wanted;
  for (let n = 2; ; n++) if (!(await taken(`${wanted}-${n}`))) return `${wanted}-${n}`;
}
const autoSlug = (title: string) => (title.trim() ? slugify(title) : "bai-viet");

/** Checks a document for this website: schema, URLs, and that every photo belongs to it. */
async function checkContent(access: Access, input: unknown) {
  if (JSON.stringify(input ?? null).length > MAX_DOC_BYTES) throw new BlogError(413, "too_large", "Bài viết quá dài.");
  const doc = cleanDoc(input);
  const ids = articleAssetIds({ contentJson: doc, coverAssetId: null, seo: {} });
  const own = await siteAssets(access.site.id, ids);
  return ids.every((i) => own.has(i)) ? doc : mapAssets(doc, (i) => (own.has(i) ? i : null));
}

async function checkFields(access: Access, input: ArticleInput) {
  const parsed = articleInput.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new BlogError(422, "invalid", `Thông tin chưa hợp lệ ở ô “${issue.path.join(".")}”${issue.code === "too_big" ? ": quá dài." : "."}`);
  }
  const { contentJson, seo, slug, ...rest } = parsed.data;
  const fields: Partial<Article> = { ...rest };
  if (contentJson !== undefined) {
    fields.contentJson = await checkContent(access, contentJson);
    fields.schemaVersion = SCHEMA_VERSION;
  }
  if (seo) {
    const canonical = seo.canonical?.trim();
    if (canonical && !(safeUrl(canonical) && /^https?:/i.test(canonical))) throw new BlogError(422, "invalid", "Canonical phải là địa chỉ đầy đủ, bắt đầu bằng https://");
    fields.seo = { ...(seo.title ? { title: seo.title } : {}), ...(seo.description ? { description: seo.description } : {}), ...(canonical ? { canonical } : {}), ...(seo.shareAssetId ? { shareAssetId: seo.shareAssetId } : {}), ...(seo.noindex ? { noindex: true } : {}) } satisfies ArticleSeo;
  }
  const photos = [fields.coverAssetId, fields.seo?.shareAssetId].filter((x): x is string => !!x);
  const own = await siteAssets(access.site.id, photos);
  if (photos.some((p) => !own.has(p))) throw new BlogError(422, "bad_asset", "Ảnh này không thuộc website đang chỉnh sửa.");
  return { fields, slug: slug?.trim() };
}

export async function createArticle(access: Access, input: ArticleInput = {}, extra: { legacyPostId?: string; translationOf?: string; locale?: string } = {}): Promise<Article> {
  need(access, "write");
  const { fields, slug } = await checkFields(access, input);
  const [row] = await db
    .insert(a)
    .values({
      contentJson: emptyDoc(),
      locale: access.site.locale,
      ...fields,
      ...extra,
      siteId: access.site.id,
      slug: await freeSlug(access.site.id, slug ? slugify(slug) : autoSlug(fields.title ?? "")),
      slugCustom: !!slug,
      createdBy: access.userId,
      updatedBy: access.userId,
    })
    .returning();
  return row;
}

/* ---------- languages ---------- */
/** The original and its translations; each is an article of its own. */
export async function languagesOf(article: Pick<Article, "id" | "translationOf">) {
  const root = article.translationOf ?? article.id;
  return db.select({ id: a.id, locale: a.locale, status: a.status, live: sql<boolean>`${a.publishedRevisionId} is not null` }).from(a).where(or(eq(a.id, root), eq(a.translationOf, root)));
}
/** The article in another language: opened when it exists, otherwise made from the original, so every photo is already in its place. */
export async function translateArticle(access: Access, article: Article, locale: string, own: ArticleInput = {}): Promise<Article> {
  need(access, "write");
  if (!Object.hasOwn(articleLocales, locale)) throw new BlogError(422, "invalid", "Ngôn ngữ này chưa được hỗ trợ.");
  const known = (await languagesOf(article)).find((x) => x.locale === locale);
  if (known) return articleOfSite(access, known.id);
  const from = article.translationOf ? await articleOfSite(access, article.translationOf) : article;
  const { title, excerpt, contentJson, coverAssetId, category, tags, author } = from;
  return createArticle(access, { title, excerpt, contentJson, coverAssetId, category, tags, author, slug: `${from.slug.slice(0, 110)}-${locale}`, ...own }, { translationOf: from.id, locale });
}

const conflict = async (id: string) => {
  const [now] = await db.select({ version: a.version, updatedAt: a.updatedAt, updatedBy: a.updatedBy }).from(a).where(eq(a.id, id));
  if (!now) return notFound("Bài viết đã bị xóa.");
  const by = (await userNames([now.updatedBy])).get(now.updatedBy ?? "") ?? null;
  return new BlogError(409, "version_conflict", "Bài viết đã được lưu ở một cửa sổ hoặc thiết bị khác.", { version: now.version, updatedAt: now.updatedAt, updatedBy: by });
};

class Stale extends Error {}
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
/**
 * A transaction that answers 409 when the article changed meanwhile. The conflict is looked up only after the rollback:
 * PGlite has a single connection, so a query outside `tx` while the transaction is open would wait for itself forever.
 */
async function change<T>(id: string, run: (tx: Tx) => Promise<T>): Promise<T> {
  try {
    return await db.transaction(run);
  } catch (error) {
    if (error instanceof Stale) throw await conflict(id);
    throw error;
  }
}

async function addRevision(tx: Pick<typeof db, "insert">, article: Article, kind: (typeof r.$inferSelect)["kind"], userId: string | null) {
  const [row] = await tx.insert(r).values({ articleId: article.id, version: article.version, kind, data: snapshot(article), createdBy: userId }).returning({ id: r.id });
  return row.id;
}

/**
 * Save the working copy. `version` must be the one the editor loaded or last saved; if somebody saved in between nothing
 * is written and the caller gets a 409. mode "manual" keeps a revision; "overwrite" (chosen by the person after a conflict)
 * first keeps the version being replaced. A live article stays as it is: only its draft changes.
 */
export async function saveArticle(access: Access, article: Article, version: number, input: ArticleInput, mode: "auto" | "manual" | "overwrite" = "auto"): Promise<Article> {
  need(access, "write");
  if (article.status === "archived") throw new BlogError(409, "archived", "Bài đang ở kho lưu trữ. Khôi phục bài trước khi sửa.");
  if (!Number.isInteger(version)) throw new BlogError(422, "invalid", "Thiếu số phiên bản (version).");
  const { fields, slug } = await checkFields(access, input);
  if (article.version !== version) throw await conflict(article.id);

  if (slug !== undefined) {
    if (slug) {
      const wanted = slugify(slug);
      if (wanted !== article.slug && (await freeSlug(article.siteId, wanted, article.id)) !== wanted) throw new BlogError(422, "slug_taken", `Địa chỉ “${wanted}” đã dùng cho bài khác trên website này.`, { field: "slug" });
      fields.slug = wanted;
      fields.slugCustom = true;
    } else fields.slugCustom = false;
  }
  // until the first publish the address follows the title; a public address never changes by itself
  if (!(fields.slugCustom ?? article.slugCustom) && !article.firstPublishedAt && (fields.title !== undefined || slug === "")) {
    const base = autoSlug(fields.title ?? article.title);
    if (!new RegExp(`^${base}(-\\d+)?$`).test(article.slug)) fields.slug = await freeSlug(article.siteId, base, article.id);
  }
  return change(article.id, async (tx) => {
    if (mode === "overwrite") await addRevision(tx, article, "conflict", article.updatedBy);
    const [saved] = await tx
      .update(a)
      .set({ ...fields, status: article.status === "pending" && !access.perms.has("publish") ? "draft" : article.status === "published" ? "draft" : article.status, version: version + 1, updatedBy: access.userId, updatedAt: new Date() })
      .where(and(eq(a.id, article.id), eq(a.version, version)))
      .returning();
    if (!saved) throw new Stale();
    if (mode !== "auto") await addRevision(tx, saved, "manual", access.userId);
    else {
      const [last] = await tx.select({ at: r.createdAt }).from(r).where(eq(r.articleId, article.id)).orderBy(desc(r.createdAt)).limit(1);
      if (!last || Date.now() - last.at.getTime() > AUTO_REVISION_MS) await addRevision(tx, saved, "auto", access.userId);
    }
    return saved;
  });
}

async function setStatus(access: Access, article: Article, version: number | undefined, set: Partial<Article>, revision?: "submit") {
  return change(article.id, async (tx) => {
    const [row] = await tx
      .update(a)
      .set({ ...set, version: article.version + 1, updatedBy: access.userId, updatedAt: new Date() })
      .where(and(eq(a.id, article.id), eq(a.version, version ?? article.version)))
      .returning();
    if (!row) throw new Stale();
    if (revision) await addRevision(tx, row, revision, access.userId);
    return row;
  });
}

/** Problems found before going public. Errors stop it; warnings ask the person to confirm. */
export function publishCheck(article: Pick<Article, "title" | "contentJson" | "excerpt" | "coverAssetId">) {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!article.title.trim()) errors.push("Chưa có tiêu đề bài viết.");
  if (isBlank(article.contentJson)) errors.push("Bài chưa có nội dung.");
  const check = reviewDoc(article.contentJson);
  if (check.unverified) warnings.push(`Còn ${check.unverified} chỗ ghi “[cần xác minh: …]”.`);
  if (check.emptySlots) warnings.push(`Còn ${check.emptySlots} vị trí ảnh chưa chọn ảnh — các vị trí này sẽ không hiện trên website.`);
  if (check.badCta) warnings.push(`Có ${check.badCta} nút liên hệ thiếu chữ hoặc đường dẫn — nút sẽ không hiện.`);
  if (check.missingAlt) warnings.push(`Có ${check.missingAlt} ảnh chưa có mô tả thay thế (alt).`);
  return { errors, warnings };
}

export async function submitArticle(access: Access, article: Article, version?: number) {
  need(access, "write");
  if (article.status !== "draft") throw new BlogError(409, "bad_status", "Chỉ gửi duyệt được bài đang là bản nháp.");
  const { errors } = publishCheck(article);
  if (errors.length) throw new BlogError(422, "not_ready", errors.join(" "));
  return setStatus(access, article, version, { status: "pending" }, "submit");
}
/** Reviewer sends it back, or the writer takes it back. */
export async function returnArticle(access: Access, article: Article, version?: number) {
  need(access, "write");
  if (article.status !== "pending") throw new BlogError(409, "bad_status", "Bài không ở trạng thái chờ duyệt.");
  return setStatus(access, article, version, { status: "draft" });
}

/** delivery: the webhook to send; also: those of its translations */
export type ChangeResult = { article: Article; delivery: string | null; also?: string[] };

export async function publishArticle(access: Access, article: Article, opts: { version?: number; confirm?: boolean } = {}): Promise<ChangeResult> {
  need(access, "publish");
  if (article.status === "archived") throw new BlogError(409, "archived", "Khôi phục bài khỏi lưu trữ trước khi xuất bản.");
  const { errors, warnings } = publishCheck(article);
  if (errors.length) throw new BlogError(422, "not_ready", errors.join(" "));
  if (warnings.length && !opts.confirm) throw new BlogError(422, "needs_confirm", warnings.join(" "), { warnings });
  const { articleRedirects: red } = schema;
  return change(article.id, async (tx) => {
    const now = new Date();
    const next = { ...article, version: article.version + 1 };
    const revisionId = await addRevision(tx, next, "publish", access.userId);
    const [row] = await tx
      .update(a)
      .set({
        status: "published",
        version: next.version,
        publishedRevisionId: revisionId,
        publishedVersion: next.version,
        publishedSlug: article.slug,
        publishedAt: now,
        firstPublishedAt: article.firstPublishedAt ?? now,
        updatedBy: access.userId,
        updatedAt: now,
      })
      .where(and(eq(a.id, article.id), eq(a.version, opts.version ?? article.version)))
      .returning();
    if (!row) throw new Stale();
    // the address belongs to this article now; its former public address points here
    await tx.delete(red).where(and(eq(red.siteId, article.siteId), eq(red.fromSlug, article.slug)));
    const previous = article.publishedSlug && article.publishedSlug !== article.slug ? article.publishedSlug : null;
    if (previous) await tx.insert(red).values({ siteId: article.siteId, fromSlug: previous, articleId: article.id }).onConflictDoUpdate({ target: [red.siteId, red.fromSlug], set: { articleId: article.id } });
    if (article.legacyPostId) await tx.update(schema.posts).set({ published: false }).where(eq(schema.posts.id, article.legacyPostId));
    await syncPublicAssets(tx, article.siteId);
    const delivery = await queueEvent(tx, access.site, article.publishedRevisionId ? "article.updated" : "article.published", { articleId: row.id, slug: row.slug, previousSlug: previous, contentVersion: row.version });
    return { article: row, delivery };
  });
}

async function takeDown(access: Access, article: Article, status: ArticleStatus, version?: number): Promise<ChangeResult> {
  return change(article.id, async (tx) => {
    const [row] = await tx
      .update(a)
      // publishedSlug is freed; firstPublishedAt stays, so the address still does not follow the title
      .set({ status, publishedRevisionId: null, publishedVersion: null, publishedSlug: null, version: article.version + 1, updatedBy: access.userId, updatedAt: new Date() })
      .where(and(eq(a.id, article.id), eq(a.version, version ?? article.version)))
      .returning();
    if (!row) throw new Stale();
    // taking down the original takes its translations down with it
    const translations = article.translationOf ? [] : (await tx.select().from(a).where(eq(a.translationOf, article.id))).filter((x) => x.publishedRevisionId || (status === "archived" && x.status !== "archived"));
    const also: string[] = [];
    for (const x of translations) {
      await tx.update(a).set({ status, publishedRevisionId: null, publishedVersion: null, publishedSlug: null, version: x.version + 1, updatedBy: access.userId, updatedAt: new Date() }).where(eq(a.id, x.id));
      const event = x.publishedRevisionId && (await queueEvent(tx, access.site, "article.unpublished", { articleId: x.id, slug: x.publishedSlug, contentVersion: x.version + 1 }));
      if (event) also.push(event);
    }
    if (article.publishedRevisionId || translations.length) await syncPublicAssets(tx, article.siteId);
    const delivery = article.publishedRevisionId ? await queueEvent(tx, access.site, "article.unpublished", { articleId: row.id, slug: article.publishedSlug, contentVersion: row.version }) : null;
    return { article: row, delivery, also };
  });
}
export async function unpublishArticle(access: Access, article: Article, version?: number) {
  need(access, "publish");
  if (!article.publishedRevisionId) throw new BlogError(409, "bad_status", "Bài chưa được đăng.");
  return takeDown(access, article, "draft", version);
}
export async function archiveArticle(access: Access, article: Article) {
  need(access, article.publishedRevisionId ? "publish" : "write");
  return takeDown(access, article, "archived");
}
export async function unarchiveArticle(access: Access, article: Article) {
  need(access, "write");
  if (article.status !== "archived") throw new BlogError(409, "bad_status", "Bài không ở kho lưu trữ.");
  const row = await setStatus(access, article, undefined, { status: "draft" });
  if (!article.translationOf) await db.update(a).set({ status: "draft", version: sql`${a.version} + 1`, updatedAt: new Date() }).where(and(eq(a.translationOf, article.id), eq(a.status, "archived")));
  return row;
}
export async function deleteArticle(access: Access, article: Article) {
  need(access, "publish");
  if (article.status !== "archived") throw new BlogError(409, "bad_status", "Chuyển bài vào lưu trữ trước khi xóa hẳn.");
  await db.delete(a).where(eq(a.id, article.id));
}

/* ---------- history ---------- */
export async function listRevisions(article: Article) {
  const rows = await db.select({ id: r.id, version: r.version, kind: r.kind, createdBy: r.createdBy, createdAt: r.createdAt, title: sql<string>`${r.data}->>'title'` }).from(r).where(eq(r.articleId, article.id)).orderBy(desc(r.createdAt), desc(r.version)).limit(100);
  const names = await userNames(rows.map((x) => x.createdBy));
  return rows.map(({ createdBy, ...x }) => ({ ...x, by: names.get(createdBy ?? "") ?? null, live: x.id === article.publishedRevisionId }));
}
export async function getRevision(article: Article, id: string) {
  const [row] = await db.select().from(r).where(and(eq(r.id, id), eq(r.articleId, article.id)));
  if (!row) throw notFound("Không tìm thấy phiên bản.");
  return row;
}
/** Bring an old version back as the working copy. What is there now is kept in the history first. */
export async function restoreRevision(access: Access, article: Article, revisionId: string, version: number) {
  const data: ArticleInput = { ...(await getRevision(article, revisionId)).data };
  delete data.slug; // the address is not part of what is restored
  return saveArticle(access, article, version, data, "overwrite");
}

/* ---------- copy to another website ---------- */
/** An independent article: its own photos rows, address, SEO; the target site's brand applies when rendered. */
export async function copyArticle(from: Access, article: Article, to: Access): Promise<Article> {
  need(from, "read");
  need(to, "write");
  need(to, "media");
  let map = new Map<string, string>();
  if (to.site.id !== from.site.id) {
    const own = await siteAssets(from.site.id, articleAssetIds(article));
    for (const asset of own.values()) {
      const { id, filename, alt, storage, storageKey, mime, size, width, height, smWidth } = asset;
      const m = schema.mediaAssets;
      await db.insert(m).values({ filename, alt, storage, storageKey, mime, size, width, height, smWidth, siteId: to.site.id, isPublic: false, createdBy: to.userId }).onConflictDoNothing();
      const [copy] = await db.select({ id: m.id }).from(m).where(and(eq(m.siteId, to.site.id), eq(m.storage, asset.storage), eq(m.storageKey, asset.storageKey)));
      map.set(id, copy.id);
    }
  } else map = new Map(articleAssetIds(article).map((i) => [i, i]));
  const same = to.site.id === from.site.id;
  return createArticle(to, {
    title: same ? `${article.title || "Chưa có tiêu đề"} (bản sao)` : article.title,
    excerpt: article.excerpt,
    contentJson: mapAssets(article.contentJson, (i) => map.get(i) ?? null),
    coverAssetId: map.get(article.coverAssetId ?? "") ?? null,
    category: same ? article.category : "",
    tags: article.tags,
    author: same ? article.author : "",
  }, { locale: article.locale });
}

/* ---------- lists ---------- */
export async function listArticles(access: Access, o: { status?: string; q?: string; category?: string; page?: number; perPage?: number; /** one row per article: its translations are listed in `languages` */ grouped?: boolean } = {}) {
  need(access, "read");
  const perPage = o.perPage ?? 20;
  const site = eq(a.siteId, access.site.id);
  const q = o.q?.trim();
  const like = `%${q?.replace(/[%_\\]/g, "\\$&")}%`;
  const status = o.status === "live" ? isNotNull(a.publishedRevisionId) : ["draft", "pending", "published", "archived"].includes(o.status ?? "") ? eq(a.status, o.status as ArticleStatus) : ne(a.status, "archived");
  // a translation waiting for approval, or searched for by its own title, still gets a row
  const group = !o.grouped || q || o.status === "pending" ? undefined : isNull(a.translationOf);
  const where = and(site, status, group, q ? or(ilike(a.title, like), ilike(a.slug, like)) : undefined, o.category ? eq(a.category, o.category) : undefined);
  const [rows, [total], counts] = await Promise.all([
    db
      .select({ id: a.id, locale: a.locale, translationOf: a.translationOf, title: a.title, slug: a.slug, excerpt: a.excerpt, status: a.status, category: a.category, tags: a.tags, author: a.author, version: a.version, publishedVersion: a.publishedVersion, publishedSlug: a.publishedSlug, coverAssetId: a.coverAssetId, publishedAt: a.publishedAt, updatedAt: a.updatedAt, updatedBy: a.updatedBy, live: sql<boolean>`${a.publishedRevisionId} is not null` })
      .from(a)
      .where(where)
      .orderBy(desc(a.updatedAt))
      .limit(perPage)
      .offset(((o.page ?? 1) - 1) * perPage),
    db.select({ n: count() }).from(a).where(where),
    db.select({ status: a.status, n: count() }).from(a).where(and(site, o.grouped ? or(isNull(a.translationOf), eq(a.status, "pending")) : undefined)).groupBy(a.status),
  ]);
  const names = await userNames(rows.map((x) => x.updatedBy));
  const translations = rows.length ? await db.select({ of: a.translationOf, id: a.id, locale: a.locale, status: a.status, live: sql<boolean>`${a.publishedRevisionId} is not null` }).from(a).where(inArray(a.translationOf, rows.map((x) => x.id))).orderBy(a.locale) : [];
  return {
    items: rows.map(({ updatedBy, ...x }) => ({ ...x, updatedBy: names.get(updatedBy ?? "") ?? null, languages: translations.filter((l) => l.of === x.id).map(({ id, locale, status, live }) => ({ id, locale, status, live })) })),
    total: total.n,
    counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<ArticleStatus, number>>,
  };
}

/** What the editor needs: the working copy plus the photos it shows. */
export async function editorView(access: Access, article: Article) {
  const assets = await siteAssets(article.siteId, articleAssetIds(article));
  const [names, languages] = await Promise.all([userNames([article.updatedBy]), languagesOf(article)]);
  return {
    ...snapshot(article),
    id: article.id,
    siteId: article.siteId,
    locale: article.locale,
    translationOf: article.translationOf,
    languages,
    slugCustom: article.slugCustom,
    status: article.status,
    version: article.version,
    live: !!article.publishedRevisionId,
    publishedSlug: article.publishedSlug,
    publishedVersion: article.publishedVersion,
    publishedAt: article.publishedAt?.toISOString() ?? null,
    everPublished: !!article.firstPublishedAt,
    updatedAt: article.updatedAt.toISOString(),
    updatedBy: names.get(article.updatedBy ?? "") ?? null,
    perms: [...access.perms],
    assets: [...assets.values()].map(assetView),
  };
}
export type EditorArticle = Awaited<ReturnType<typeof editorView>>;

/* ---------- the live version, for everyone outside the studio ---------- */
export type LiveArticle = { id: string; siteId: string; locale: string; translationOf: string | null; data: ArticleData; contentVersion: number; publishedAt: Date; updatedAt: Date };
const liveRow = { id: a.id, siteId: a.siteId, locale: a.locale, translationOf: a.translationOf, data: r.data, contentVersion: r.version, publishedAt: a.firstPublishedAt, updatedAt: a.publishedAt };
const toLive = (x: { publishedAt: Date | null; updatedAt: Date | null } & Omit<LiveArticle, "publishedAt" | "updatedAt">): LiveArticle => ({ ...x, publishedAt: x.publishedAt!, updatedAt: x.updatedAt! });

export async function liveArticles(siteId: string, o: { page?: number; perPage?: number; category?: string; tag?: string; q?: string; locale?: string } = {}) {
  const where = and(
    eq(a.siteId, siteId),
    o.locale ? eq(a.locale, o.locale) : undefined,
    o.category ? sql`${r.data}->>'category' = ${o.category}` : undefined,
    o.tag ? sql`${r.data}->'tags' @> ${JSON.stringify([o.tag])}::jsonb` : undefined,
    o.q ? sql`${r.data}->>'title' ilike ${`%${o.q.replace(/[%_\\]/g, "\\$&")}%`}` : undefined,
  );
  const base = db.select(liveRow).from(a).innerJoin(r, eq(r.id, a.publishedRevisionId)).where(where).orderBy(desc(a.firstPublishedAt), desc(a.id));
  const [rows, [total]] = await Promise.all([
    o.perPage ? base.limit(o.perPage).offset(((o.page ?? 1) - 1) * o.perPage) : base,
    db.select({ n: count() }).from(a).innerJoin(r, eq(r.id, a.publishedRevisionId)).where(where),
  ]);
  return { items: rows.map(toLive), total: total.n };
}
/** By public address; an old address answers with the new one in `movedTo`. */
export async function liveBySlug(siteId: string, slug: string): Promise<{ article: LiveArticle } | { movedTo: string } | null> {
  const [row] = await db.select(liveRow).from(a).innerJoin(r, eq(r.id, a.publishedRevisionId)).where(and(eq(a.siteId, siteId), eq(a.publishedSlug, slug)));
  if (row) return { article: toLive(row) };
  const { articleRedirects: red } = schema;
  const [moved] = await db.select({ to: a.publishedSlug }).from(red).innerJoin(a, eq(a.id, red.articleId)).where(and(eq(red.siteId, siteId), eq(red.fromSlug, slug)));
  return moved?.to ? { movedTo: moved.to } : null;
}
export async function liveRedirects(siteId: string) {
  const { articleRedirects: red } = schema;
  return db.select({ from: red.fromSlug, to: a.publishedSlug }).from(red).innerJoin(a, eq(a.id, red.articleId)).where(and(eq(red.siteId, siteId), isNotNull(a.publishedSlug)));
}
export async function assetsOf(list: { siteId: string; data: ArticleData }[]) {
  const ids = [...new Set(list.flatMap((x) => articleAssetIds(x.data)))];
  if (!ids.length) return new Map<string, typeof schema.mediaAssets.$inferSelect>();
  const m = schema.mediaAssets;
  return new Map((await db.select().from(m).where(inArray(m.id, ids))).map((x) => [x.id, x]));
}
export type { Article, DocNode };
