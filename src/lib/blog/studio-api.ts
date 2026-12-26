import { and, desc, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { BlogError, createKey, managedOrgs, need, notFound, siteAccess, type StudioUser } from "./access";
import { runAi } from "./ai";
import { autoTranslate } from "./ai-translate";
import {
  archiveArticle, articleFor, copyArticle, createArticle, deleteArticle, editorView, getRevision, listArticles, listRevisions, publishArticle,
  restoreRevision, returnArticle, saveArticle, submitArticle, unarchiveArticle, translateArticle, unpublishArticle, type ArticleInput, type ChangeResult,
} from "./articles";
import { cleanDoc, isBlank } from "./doc";
import { body, errorResponse, json, pageOf, upload, type Hooks } from "./http";
import { convertLegacyPost } from "./legacy";
import { articleAssetIds, assetBytes, assetUrl, deleteAsset, importLibraryPhoto, listAssets, siteAssets, updateAsset, uploadAsset } from "./media";
import { exportHtml, previewPage } from "./publication";
import { createOrg, createSite, getBrand, orgMembers, removeMember, saveMember, updateSite } from "./sites";
import { builtinTemplates, type TemplateView } from "./templates";
import { deliver, listDeliveries, queueEvent, retryDelivery } from "./webhooks";

/**
 * /api/admin/blog/… — everything the studio's screens call. Each branch starts by turning the id in the address into an
 * Access (siteAccess / articleFor / orgAccess): there is no path to data that skips it.
 */
export async function handleStudio(request: Request, path: string[], user: StudioUser | null, hooks: Hooks): Promise<Response> {
  try {
    if (!user) throw new BlogError(401, "signed_out", "Phiên đăng nhập đã hết hạn. Đăng nhập lại ở tab khác rồi bấm Thử lại — nội dung vẫn ở đây.");
    // the session cookie is SameSite=Lax; this also refuses same-site subdomains
    const origin = request.headers.get("origin");
    if (request.method !== "GET" && origin && new URL(origin).host !== request.headers.get("host")) throw new BlogError(403, "bad_origin", "Yêu cầu không hợp lệ.");
    const [root, id, sub, subId, last] = path;
    const answer = root === "sites" && id ? await sites(request, user, hooks, id, sub, subId, last) : root === "articles" && id ? await articles(request, user, hooks, id, sub, subId, last) : root === "orgs" ? await orgs(request, user, id, sub, subId) : root === "legacy" && id ? await legacy(request, user, id) : null;
    if (!answer) throw notFound("Không có chức năng này.");
    return answer;
  } catch (e) {
    return errorResponse(e);
  }
}

async function sites(request: Request, user: StudioUser, hooks: Hooks, siteId: string, sub?: string, subId?: string, last?: string) {
  const access = await siteAccess(user, siteId);
  const url = new URL(request.url);
  const route = `${request.method} ${sub ?? ""}${subId ? "/*" : ""}${last ? `/${last}` : ""}`;
  switch (route) {
    case "PATCH ":
      await updateSite(access, await body(request));
      hooks.changed(access.site, null); // brand colours are part of the public page
      return json({ ok: true });
    case "GET articles":
      return json(await listArticles(access, { status: url.searchParams.get("status") ?? "", q: url.searchParams.get("q") ?? "", category: url.searchParams.get("category") ?? "", grouped: true, ...pageOf(url.searchParams) }));
    case "POST articles": {
      const { templateId, ...input } = await body(request);
      const template = templateId ? (await templatesOf(siteId)).find((t) => t.id === templateId) : null;
      if (templateId && !template) throw notFound("Không tìm thấy mẫu bài.");
      const article = await createArticle(access, { ...(input as ArticleInput), ...(template ? { contentJson: template.contentJson } : {}) });
      return json({ id: article.id }, { status: 201 });
    }
    case "GET media":
      return json(await listAssets(access, url.searchParams.get("q") ?? "", pageOf(url.searchParams).page, pageOf(url.searchParams, 100, 40).perPage));
    case "POST media": {
      need(access, "media");
      const file = await upload(request);
      return json(await uploadAsset(access, file.bytes, file.name, file.alt), { status: 201 });
    }
    case "POST media/*": // media/import {mediaId}
      if (subId !== "import") return null;
      return json(await importLibraryPhoto(access, String((await body(request)).mediaId ?? "")), { status: 201 });
    case "PATCH media/*":
      return json(await updateAsset(access, subId!, String((await body(request)).alt ?? "")));
    case "DELETE media/*":
      await deleteAsset(access, subId!);
      return json({ ok: true });
    case "GET templates":
      return json({ items: await templatesOf(siteId) });
    case "POST templates": {
      need(access, "write");
      const input = await body(request);
      const name = String(input.name ?? "").trim().slice(0, 100);
      const doc = cleanDoc(input.contentJson);
      if (!name) throw new BlogError(422, "invalid", "Đặt tên cho mẫu.");
      if (isBlank(doc) && doc.content!.length < 2) throw new BlogError(422, "invalid", "Mẫu chưa có nội dung.");
      const [row] = await db.insert(schema.articleTemplates).values({ siteId, name, description: String(input.description ?? "").trim().slice(0, 300), contentJson: doc, createdBy: user.id }).returning({ id: schema.articleTemplates.id });
      return json(row, { status: 201 });
    }
    case "DELETE templates/*": {
      need(access, "publish");
      const t = schema.articleTemplates;
      await db.delete(t).where(and(eq(t.id, subId!), eq(t.siteId, siteId)));
      return json({ ok: true });
    }
    case "POST ai":
      return json(await runAi(access, await body(request), request.signal));
    case "GET keys": {
      need(access, "manage");
      const c = schema.siteCredentials;
      return json({ items: await db.select({ id: c.id, name: c.name, prefix: c.prefix, scopes: c.scopes, lastUsedAt: c.lastUsedAt, createdAt: c.createdAt }).from(c).where(and(eq(c.siteId, siteId), isNull(c.revokedAt))).orderBy(desc(c.createdAt)) });
    }
    case "POST keys": {
      const input = await body(request);
      return json(await createKey(access, String(input.name ?? ""), Array.isArray(input.scopes) ? input.scopes.map(String) : []), { status: 201 });
    }
    case "DELETE keys/*": {
      need(access, "manage");
      const c = schema.siteCredentials;
      await db.update(c).set({ revokedAt: new Date() }).where(and(eq(c.id, subId!), eq(c.siteId, siteId)));
      return json({ ok: true });
    }
    case "GET deliveries":
      return json({ items: await listDeliveries(access) });
    case "POST deliveries": {
      need(access, "manage");
      const event = await queueEvent(db, access.site, "webhook.test", {});
      if (!event) throw new BlogError(409, "no_webhook", "Website chưa có địa chỉ webhook.");
      await deliver(event, 1);
      return json({ items: await listDeliveries(access) });
    }
    case "POST deliveries/*":
      await retryDelivery(access, subId!);
      return json({ items: await listDeliveries(access) });
  }
  return null;
}

export async function templatesOf(siteId: string): Promise<TemplateView[]> {
  const t = schema.articleTemplates;
  const own = await db.select({ id: t.id, name: t.name, description: t.description, contentJson: t.contentJson }).from(t).where(eq(t.siteId, siteId)).orderBy(desc(t.createdAt));
  return [...builtinTemplates(), ...own.map((x) => ({ ...x, builtin: false }))];
}

async function articles(request: Request, user: StudioUser, hooks: Hooks, id: string, sub?: string, subId?: string, last?: string) {
  const { access, article } = await articleFor(user, id);
  const view = async (x: typeof article) => json(await editorView(access, x));
  const input = ["POST", "PATCH"].includes(request.method) ? await body(request) : {};
  const version = typeof input.version === "number" ? input.version : undefined;
  if (request.method === "GET") {
    if (!sub) return view(article);
    if (sub === "revisions" && !subId) return json({ items: await listRevisions(article) });
    if (sub === "revisions") {
      const rev = await getRevision(article, subId!);
      return html(previewPage(access.site, rev.data, await siteAssets(article.siteId, articleAssetIds(rev.data)), await getBrand(article.siteId), article.locale));
    }
    const assets = await siteAssets(article.siteId, articleAssetIds(article));
    const brand = await getBrand(article.siteId);
    if (sub === "preview") return html(previewPage(access.site, article, assets, brand, article.locale));
    if (sub === "export") {
      const embed = new URL(request.url).searchParams.get("embed") === "1";
      const inlined = new Map<string, string>();
      if (embed)
        for (const a of assets.values()) {
          const bytes = await assetBytes(a, "lg");
          if (bytes) inlined.set(a.id, `data:image/webp;base64,${Buffer.from(bytes).toString("base64")}`);
        }
      const file = exportHtml(article, brand, assets, (a) => (embed ? (inlined.get(a) ?? null) : assetUrl(a, "lg", publicOrigin(request))));
      return new Response(file, { headers: { "content-type": "text/html; charset=utf-8", "content-disposition": `attachment; filename="${article.slug}.html"`, "content-security-policy": "sandbox", "cache-control": "no-store" } });
    }
    return null;
  }
  if (request.method === "PATCH" && !sub) {
    const mode = input.mode === "manual" || input.mode === "overwrite" ? input.mode : "auto";
    return view(await saveArticle(access, article, version ?? NaN, (input.fields ?? {}) as ArticleInput, mode));
  }
  if (request.method === "DELETE" && !sub) {
    await deleteArticle(access, article);
    return json({ ok: true });
  }
  if (request.method !== "POST") return null;
  if (sub === "revisions" && last === "restore") return view(await restoreRevision(access, article, subId!, version ?? NaN));
  const went = async (result: ChangeResult) => {
    for (const delivery of [result.delivery, ...(result.also ?? [])]) hooks.changed(access.site, delivery);
    return view(result.article);
  };
  switch (sub) {
    case "submit":
      return view(await submitArticle(access, article, version));
    case "return":
      return view(await returnArticle(access, article, version));
    case "publish":
      return went(await publishArticle(access, article, { version, confirm: input.confirm === true }));
    case "unpublish":
      return went(await unpublishArticle(access, article, version));
    case "archive":
      return went(await archiveArticle(access, article));
    case "unarchive":
      return view(await unarchiveArticle(access, article));
    case "translations":
      return view(await (input.auto === true ? autoTranslate(access, article, String(input.locale ?? ""), request.signal) : translateArticle(access, article, String(input.locale ?? ""))));
    case "copy": {
      const target = await siteAccess(user, String(input.siteId ?? article.siteId), "write");
      return json({ id: (await copyArticle(access, article, target)).id }, { status: 201 });
    }
  }
  return null;
}

/** A draft page: no scripts, no outside requests, never indexed or cached. */
const html = (content: string) =>
  new Response(content, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, nofollow",
      "cache-control": "private, no-store",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'",
    },
  });

/** Public origin for absolute links: SITE_URL in production, the address in use during development. */
export const publicOrigin = (request: Request) => (process.env.SITE_URL || new URL(request.url).origin).replace(/\/$/, "");

async function orgs(request: Request, user: StudioUser, orgId?: string, sub?: string, subId?: string) {
  const route = `${request.method} ${orgId ? "*" : ""}${sub ? `/${sub}` : ""}${subId ? "/*" : ""}`;
  switch (route) {
    case "GET ":
      return json({ items: await managedOrgs(user) });
    case "POST ":
      return json(await createOrg(user, String((await body(request)).name ?? "")), { status: 201 });
    case "POST */sites":
      return json(await createSite(user, orgId!, await body(request)), { status: 201 });
    case "GET */members":
      return json(await orgMembers(user, orgId!));
    case "POST */members":
      await saveMember(user, orgId!, await body(request));
      return json(await orgMembers(user, orgId!));
    case "DELETE */members/*":
      await removeMember(user, orgId!, subId!);
      return json(await orgMembers(user, orgId!));
  }
  return null;
}

async function legacy(request: Request, user: StudioUser, postId: string) {
  if (request.method !== "POST") return null;
  return json({ id: await convertLegacyPost(user, postId) }, { status: 201 });
}
