import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { assetsOf, liveArticles, liveBySlug } from "./articles";
import { brandCss } from "./brand";
import { plainText } from "./doc";
import { assetUrl } from "./media";
import { publicArticle, summary } from "./publication";
import { getBrand } from "./sites";
import type { Locale } from "@/lib/i18n";

/** Blog Studio articles of this app's own website, in the shape its blog pages use for the older posts. */
const homeSite = async () => (await db.select().from(schema.sites).where(eq(schema.sites.isHome, true)))[0] ?? null;

export async function homeArticles() {
  const site = await homeSite();
  if (!site) return [];
  const { items } = await liveArticles(site.id, { perPage: 500 });
  const [assets, brand] = await Promise.all([assetsOf(items), getBrand(site.id)]);
  const css = brandCss(brand);
  // one row per article; its languages side by side, each with its own address. A missing one is covered by automatic translation.
  const groups = Map.groupBy(items, (x) => x.translationOf ?? x.id);
  return [...groups.values()].map((group) => {
    const x = group.find((g) => !g.translationOf) ?? group[0];
    const of = (l: Locale) => group.find((g) => g.locale === l)?.data;
    const [en, vi, ko] = [of("en"), of("vi"), of("ko")];
    const version = (v: (typeof group)[number]) => {
      const p = publicArticle(site, v, assets, brand, "", true);
      return { slug: v.data.slug, html: p.contentHtml!, css, seo: p.seo, author: p.author, jsonLd: p.jsonLd!, category: p.category, hasExcerpt: !!v.data.excerpt, updatedAt: v.updatedAt };
    };
    return {
      id: x.id,
      slug: x.data.slug,
      title: en?.title ?? "",
      titleVi: vi?.title ?? "",
      titleKo: ko?.title ?? null,
      excerpt: en ? summary(en) : null,
      excerptVi: vi ? summary(vi) : null,
      excerptKo: ko ? summary(ko) : null,
      body: en ? plainText(en.contentJson) : "",
      bodyVi: vi ? plainText(vi.contentJson) : "",
      bodyKo: ko ? plainText(ko.contentJson) : null,
      cover: x.data.coverAssetId ? assetUrl(x.data.coverAssetId) : null,
      photos: [] as string[],
      fbUrl: null,
      published: true,
      publishedAt: x.publishedAt,
      createdAt: x.publishedAt,
      updatedAt: x.updatedAt,
      studio: Object.fromEntries(group.map((g) => [g.locale, version(g)])) as Partial<Record<Locale, ReturnType<typeof version>>>,
    };
  });
}
/** the finished pages of an article, by language */
export type StudioPost = Awaited<ReturnType<typeof homeArticles>>[number]["studio"];

/** An address the article had before → where it is now. */
export async function homeMoved(slug: string) {
  const site = await homeSite();
  const found = site && (await liveBySlug(site.id, slug));
  return found && "movedTo" in found ? found.movedTo : null;
}
