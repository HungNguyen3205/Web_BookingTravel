import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { getGuides } from "@/lib/guides";
import { getPosts } from "@/lib/posts";
import { locales } from "@/lib/i18n";
import { pages, siteUrl } from "@/lib/market";
import { SERVICE_SLUGS } from "@/lib/service-pages";

/** Active tours include new admin-created trips; hidden services are omitted. Destination guides are listed too. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [{ services }, guides, posts] = await Promise.all([getCatalog(), getGuides(), getPosts()]);
  const paths = [
    ...pages.map((p) => p.path),
    ...SERVICE_SLUGS.map((slug) => `/services/${slug}`),
    ...services.map((s) => `/tours/${s.id}`),
    ...guides.map((g) => `/destinations/${g.id}`),
  ];
  // studio articles: one address per written language; marked "not for Google" or first published elsewhere = left out
  const articles = posts.flatMap((p) => {
    const shown = Object.entries(p.studio ?? {}).filter(([, v]) => v.seo.robots !== "noindex" && (!v.seo.canonical || v.seo.canonical.endsWith(`/blog/${v.slug}`)));
    const languages = Object.fromEntries(shown.map(([l, v]) => [l, `${siteUrl}/${l}/blog/${v.slug}`]));
    return shown.map(([l, v]) => ({ url: languages[l], lastModified: v.updatedAt, changeFrequency: "weekly" as const, priority: 0.7, alternates: { languages } }));
  });
  paths.push(...posts.filter((p) => !p.studio).map((p) => `/blog/${p.slug}`));
  const all: MetadataRoute.Sitemap = paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${siteUrl}/${lang}${path}`,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}${path}`])) },
    })),
  );
  return [...all, ...articles];
}
