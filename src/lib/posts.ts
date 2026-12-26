import { desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { homeArticles, type StudioPost } from "./blog/home-site";
import { resolveText, type Locale } from "./i18n";

export const POSTS_TAG = "posts";

/**
 * Published blog posts, newest first: Blog Studio articles together with the older posts (an article replaces the old post
 * with the same address). Cached in server memory; publishing refreshes it at once.
 */
export async function getPosts() {
  "use cache";
  cacheLife("hours");
  cacheTag(POSTS_TAG);
  const p = schema.posts;
  const [articles, older] = await Promise.all([homeArticles(), db.select().from(p).where(eq(p.published, true)).orderBy(desc(p.publishedAt), desc(p.createdAt))]);
  const taken = new Set(articles.map((a) => a.slug));
  const all: Row[] = [...articles, ...older.filter((o) => !taken.has(o.slug))];
  return all.sort((a, b) => (b.publishedAt ?? b.createdAt).getTime() - (a.publishedAt ?? a.createdAt).getTime());
}

type Row = typeof schema.posts.$inferSelect & { /** set for articles written in Blog Studio: their finished HTML and SEO, by language */ studio?: StudioPost };

/** One post in the visitor's language (Korean falls back to English, like the rest of the site). */
export function viewPost(locale: Locale, p: Row) {
  const title = resolveText(locale, p.title, p.titleVi, p.titleKo);
  const article = resolveText(locale, p.body, p.bodyVi, p.bodyKo);
  const summary = resolveText(locale, p.excerpt, p.excerptVi, p.excerptKo);
  const body = article.text;
  const studio = p.studio?.[article.source ?? locale] ?? null;
  const excerpt = summary.text || plainStart(body);
  return {
    slug: studio?.slug ?? p.slug,
    title: title.text,
    excerpt,
    body,
    autoTitle: !!title.source,
    autoExcerpt: !!(summary.source || (!summary.text && article.source && excerpt)),
    autoBody: !!article.source,
    titleSource: title.source,
    excerptSource: summary.source || (!summary.text && article.source && excerpt ? article.source : null),
    bodySource: article.source,
    // no cover picked: the first album photo stands in
    cover: p.cover || p.photos[0] || null,
    photos: p.photos,
    fbUrl: p.fbUrl,
    studio,
    date: p.publishedAt ?? p.createdAt,
    /** rough reading time, 200 words a minute */
    minutes: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
  };
}
/** The post at an address: a studio article has one address per language. */
export const postAt = (rows: Row[], slug: string) => rows.find((p) => p.slug === slug || Object.values(p.studio ?? {}).some((s) => s.slug === slug));
export type PostView = ReturnType<typeof viewPost>;

/** First ~160 characters of the text, marks removed — the summary when none was written. */
function plainStart(body: string) {
  const text = body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[#>-]+\s*/gm, "")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text;
}

/** Admin input → the album: a list of stored photo paths ("/media/…", or a file under /public/images). */
export function cleanPhotos(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const ok = input.filter((p): p is string => typeof p === "string" && p.length <= 200 && (/^\/(?!\/)[^\s]+$/.test(p) || /^[\w-]+(\/[\w.-]+)+$/.test(p)));
  return [...new Set(ok)].slice(0, MAX_POST_PHOTOS);
}
export const MAX_POST_PHOTOS = 60;

/**
 * A pasted Facebook post link → the form the embed understands, or null when it is not a Facebook link.
 * "Share" links (facebook.com/share/p/…) are short links: follow them once to the post's own address.
 */
export async function cleanFbUrl(raw: string | null | undefined): Promise<string | null> {
  if (!raw?.trim()) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !/^((www|m|web|mbasic)\.)?facebook\.com$/.test(url.hostname)) return null;
  url.hostname = "www.facebook.com";
  if (url.pathname.startsWith("/share/")) {
    try {
      const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
      const to = new URL(res.headers.get("location") ?? "", url);
      if (to.hostname === "www.facebook.com" && !/^\/(login|share|checkpoint)\b/.test(to.pathname)) url = to;
    } catch {
      // keep the link as pasted
    }
  }
  // tracking parts are not needed; permalink.php and photo links keep their ids
  for (const key of [...url.searchParams.keys()]) if (!["story_fbid", "id", "fbid", "set", "v"].includes(key)) url.searchParams.delete(key);
  url.hash = "";
  return url.toString().slice(0, 500);
}

export const postDate = (locale: Locale, d: Date | string) =>
  new Date(d).toLocaleDateString(locale === "vi" ? "vi-VN" : locale === "ko" ? "ko-KR" : "en-GB", { timeZone: "Asia/Ho_Chi_Minh", day: "numeric", month: "long", year: "numeric" });

/** "5 min read" / "5 phút đọc" / "읽는 시간 5분" */
export const readTime = (locale: Locale, minutes: number) => (locale === "vi" ? `${minutes} phút đọc` : locale === "ko" ? `읽는 시간 ${minutes}분` : `${minutes} min read`);
