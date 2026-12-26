import { accessForKey, BlogError, notFound, type Access, type Scope } from "./access";
import { articleOfSite, assetsOf, createArticle, editorView, listArticles, liveArticles, liveBySlug, liveRedirects, publishArticle, saveArticle, submitArticle, translateArticle, unpublishArticle, type ArticleInput, type ChangeResult } from "./articles";
import { brandCss } from "./brand";
import { body, errorResponse, json, pageOf, upload, type Hooks } from "./http";
import { renderAsset, uploadAsset } from "./media";
import { publicArticle } from "./publication";
import { getBrand } from "./sites";

/**
 * /api/v1/… — for the customers' own websites (docs/blog-api.md). One key = one website: there is no site id to pass, so there
 * is none to forge. The content part answers from published revisions only; drafts exist only under /manage with a scope for it.
 */
const LIMIT = 300;
const hits = new Map<string, { n: number; until: number }>();
function throttle(keyId: string) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(keyId);
  if (!h || h.until < now) hits.set(keyId, { n: 1, until: now + 60_000 });
  else if (++h.n > LIMIT) throw new BlogError(429, "rate_limited", `Tối đa ${LIMIT} yêu cầu mỗi phút cho một khóa.`);
}

export async function handleV1(request: Request, path: string[], origin: string, hooks: Hooks): Promise<Response> {
  try {
    const { access, scopes, keyId } = await accessForKey(request.headers.get("authorization"));
    throttle(keyId);
    const scope = (s: Scope) => {
      if (!scopes.has(s)) throw new BlogError(403, "missing_scope", `Khóa này không có quyền ${s}.`);
    };
    const answer = path[0] === "manage" ? await manage(request, path.slice(1), access, scope, origin, hooks) : request.method === "GET" ? (scope("content:read"), await content(request, path, access, origin)) : null;
    if (!answer) throw notFound("Không có địa chỉ API này.");
    return answer;
  } catch (e) {
    return errorResponse(e);
  }
}

/** Revalidate with If-None-Match: an unchanged article costs a 304. */
function cached(request: Request, data: unknown, tag: string) {
  const etag = `"${tag}"`;
  const headers = { etag, "cache-control": "private, max-age=60" };
  return request.headers.get("if-none-match") === etag ? new Response(null, { status: 304, headers }) : json(data, { headers });
}

async function content(request: Request, [root, slug]: string[], access: Access, origin: string) {
  const { site } = access;
  const params = new URL(request.url).searchParams;
  const brand = await getBrand(site.id);
  const css = brandCss(brand);
  if (root === "site" && !slug) return json({ name: site.name, baseUrl: site.baseUrl, articlePath: site.articlePath, locale: site.locale, categories: site.categories, css, brand: { ...brand, profile: undefined } });
  if (root === "redirects" && !slug) return json({ items: await liveRedirects(site.id) });
  if (root !== "articles") return null;
  if (slug || params.get("slug")) {
    const found = await liveBySlug(site.id, slug ?? params.get("slug")!);
    if (!found) throw notFound("Không có bài đã xuất bản với địa chỉ này.");
    if ("movedTo" in found) return json({ movedTo: found.movedTo }, { status: 200, headers: { "x-moved-to": found.movedTo } });
    const x = found.article;
    const article = publicArticle(site, x, await assetsOf([x]), brand, origin, true);
    return cached(request, { article, css }, `${x.id}-${x.contentVersion}-${hash(css + JSON.stringify(article.seo) + origin)}`);
  }
  const { page, perPage } = pageOf(params);
  const { items, total } = await liveArticles(site.id, { page, perPage, category: params.get("category") ?? "", tag: params.get("tag") ?? "", q: params.get("q") ?? "", locale: params.get("locale") || site.locale });
  const assets = await assetsOf(items);
  return json({ items: items.map((x) => publicArticle(site, x, assets, brand, origin, false)), page, perPage, total, totalPages: Math.ceil(total / perPage) }, { headers: { "cache-control": "private, max-age=60" } });
}
const hash = (v: string) => {
  let h = 5381;
  for (let i = 0; i < v.length; i++) h = (h * 33) ^ v.charCodeAt(i);
  return (h >>> 0).toString(36);
};

async function manage(request: Request, [root, id, action]: string[], access: Access, scope: (s: Scope) => void, origin: string, hooks: Hooks) {
  const route = `${request.method} ${root}${id ? "/*" : ""}${action ? `/${action}` : ""}`;
  const params = new URL(request.url).searchParams;
  if (route === "POST media") {
    scope("media:write");
    const file = await upload(request);
    const asset = await uploadAsset(access, file.bytes, file.name, file.alt);
    return json({ ...asset, url: renderAsset(asset, origin).src }, { status: 201 });
  }
  if (root !== "articles") return null;
  scope(action === "publish" || action === "unpublish" ? "articles:publish" : "articles:write");
  if (route === "GET articles") return json(await listArticles(access, { status: params.get("status") ?? "", q: params.get("q") ?? "", ...pageOf(params) }));
  if (route === "POST articles") return json(await editorView(access, await createArticle(access, (await body(request)) as ArticleInput)), { status: 201 });
  if (!id) return null;
  const article = await articleOfSite(access, id);
  if (route === "GET articles/*") return json(await editorView(access, article));
  const input = await body(request);
  const version = typeof input.version === "number" ? input.version : undefined;
  if (route === "PATCH articles/*") {
    const fields = { ...input };
    delete fields.version;
    return json(await editorView(access, await saveArticle(access, article, version ?? NaN, fields as ArticleInput, "manual")));
  }
  if (route === "POST articles/*/translations") return json(await editorView(access, await translateArticle(access, article, String(input.locale ?? ""))));
  if (route === "POST articles/*/submit") return json(await editorView(access, await submitArticle(access, article, version)));
  if (route === "POST articles/*/publish" || route === "POST articles/*/unpublish") {
    const result: ChangeResult = action === "publish" ? await publishArticle(access, article, { version, confirm: input.confirm === true }) : await unpublishArticle(access, article, version);
    for (const delivery of [result.delivery, ...(result.also ?? [])]) hooks.changed(access.site, delivery);
    return json(await editorView(access, result.article));
  }
  return null;
}
