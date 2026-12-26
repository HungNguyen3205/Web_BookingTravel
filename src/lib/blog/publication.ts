import { articleAssetIds, renderAsset } from "./media";
import type { Site } from "./access";
import { brandCss } from "./brand";
import { headings, plainText, type DocNode } from "./doc";
import { esc, renderBody } from "./render";
import type { LiveArticle } from "./articles";
import type { ArticleData, BrandSettings } from "./types";

/** An article as the outside world receives it: metadata, structured data, checked HTML. Shared by the API, preview, export and this site's own blog. */
type AssetRow = Parameters<typeof renderAsset>[0] & { alt: string };
export type Assets = Map<string, AssetRow>;

/** Address pattern of a language: "/vi/blog/{slug}" becomes "/en/blog/{slug}"; a website without a language in its addresses keeps the pattern. */
export const localePath = (site: Pick<Site, "articlePath" | "locale">, locale: string) => (site.articlePath.startsWith(`/${site.locale}/`) ? site.articlePath.replace(`/${site.locale}/`, `/${locale}/`) : site.articlePath);
export const articleUrl = (site: Pick<Site, "baseUrl" | "articlePath" | "locale">, slug: string, locale = site.locale) => (site.baseUrl ? site.baseUrl + localePath(site, locale).replace("{slug}", slug) : null);
const tocTitles: Record<string, string> = { vi: "Mục lục", en: "In this article", ko: "목차" };
export const summary = (d: Pick<ArticleData, "excerpt" | "contentJson">, max = 160) => {
  const text = d.excerpt || plainText(d.contentJson).replace(/\s+/g, " ").trim();
  return text.length > max && !d.excerpt ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};
export const bodyHtml = (doc: DocNode, assets: Assets, brand: BrandSettings, origin = "", locale = "vi") =>
  renderBody(doc, { toc: brand.toc, tocTitle: tocTitles[locale], asset: (id) => (assets.has(id) ? renderAsset(assets.get(id)!, origin) : null) });

export function publicArticle(site: Site, x: LiveArticle, assets: Assets, brand: BrandSettings, origin: string, full: boolean) {
  const d = x.data;
  const image = (id: string | null | undefined) => {
    const a = id ? assets.get(id) : undefined;
    return a ? { id: a.id, url: renderAsset(a, origin).src, smallUrl: renderAsset(a, origin).small, width: a.width, height: a.height, alt: a.alt } : null;
  };
  const url = articleUrl(site, d.slug, x.locale);
  const cover = image(d.coverAssetId);
  const share = image(d.seo.shareAssetId) ?? cover;
  const description = d.seo.description || summary(d);
  const canonical = d.seo.canonical || url;
  return {
    id: x.id,
    locale: x.locale,
    translationOf: x.translationOf,
    slug: d.slug,
    url,
    title: d.title,
    excerpt: d.excerpt,
    category: d.category || null,
    tags: d.tags,
    author: d.author || null,
    publishedAt: x.publishedAt.toISOString(),
    updatedAt: x.updatedAt.toISOString(),
    contentVersion: x.contentVersion,
    cover,
    seo: { title: d.seo.title || d.title, description, canonical, image: share, robots: d.seo.noindex ? "noindex" : "index,follow" },
    ...(full
      ? {
          contentJson: d.contentJson,
          contentHtml: bodyHtml(d.contentJson, assets, brand, origin, x.locale),
          toc: headings(d.contentJson),
          assets: articleAssetIds(d).map(image).filter((i) => i !== null),
          // only facts the article really has: no invented author, rating or organisation details
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: d.title,
            description,
            ...(share ? { image: [share.url] } : {}),
            datePublished: x.publishedAt.toISOString(),
            dateModified: x.updatedAt.toISOString(),
            inLanguage: x.locale,
            ...(d.author ? { author: { "@type": "Person", name: d.author } } : {}),
            publisher: { "@type": "Organization", name: site.name },
            ...(canonical ? { mainEntityOfPage: canonical } : {}),
          },
        }
      : {}),
  };
}
export type PublicArticle = ReturnType<typeof publicArticle>;

/** The working copy as a page of its own: signed-in people only, never indexed (see the route's headers). */
export function previewPage(site: Site, d: ArticleData, assets: Assets, brand: BrandSettings, locale = site.locale) {
  const cover = d.coverAssetId ? assets.get(d.coverAssetId) : undefined;
  return `<!doctype html><html lang="${esc(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(d.title || "Chưa có tiêu đề")} — xem trước</title><style>body{margin:0;background:#fff}main{max-width:820px;margin:0 auto;padding:32px 20px 64px}.pv-cover{display:block;width:100%;height:auto;max-height:460px;object-fit:cover;margin:0 0 28px;border-radius:${brand.radius}px}.pv-meta{margin:0 0 1em;color:#5f6c80;font-size:.85em}
${brandCss(brand)}</style></head><body><main><header class="dbs-article">${d.category ? `<p class="pv-meta">${esc(d.category)}</p>` : ""}<h1>${esc(d.title || "Chưa có tiêu đề")}</h1>${d.author ? `<p class="pv-meta">${esc(d.author)}</p>` : ""}${d.excerpt ? `<p class="dbs-lead">${esc(d.excerpt)}</p>` : ""}</header>${cover ? `<img class="pv-cover" src="${esc(renderAsset(cover).src)}" alt="${esc(cover.alt)}">` : ""}${bodyHtml(d.contentJson, assets, brand, "", locale)}</main></body></html>`;
}

/** Paste-anywhere HTML: scoped CSS + body. `src` decides how photos are addressed (absolute links, or embedded). */
export function exportHtml(d: ArticleData, brand: BrandSettings, assets: Assets, src: (id: string) => string | null) {
  return `<!-- ${esc(d.title)} — DANAVA Blog Studio -->\n<style>\n${brandCss(brand)}\n</style>\n<article>\n<div class="dbs-article"><h1>${esc(d.title)}</h1></div>\n${renderBody(d.contentJson, {
    toc: brand.toc,
    asset: (id) => {
      const a = assets.get(id);
      const url = src(id);
      return a && url ? { src: url, width: a.width, height: a.height } : null;
    },
  })}\n</article>\n`;
}
