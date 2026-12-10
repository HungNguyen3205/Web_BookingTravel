import { desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { pick, type Locale } from "./i18n";

export const POSTS_TAG = "posts";

/** Published blog posts, newest first. Cached in server memory; Admin → Blog refreshes it at once. */
export async function getPosts() {
  "use cache";
  cacheLife("hours");
  cacheTag(POSTS_TAG);
  const p = schema.posts;
  return db.select().from(p).where(eq(p.published, true)).orderBy(desc(p.publishedAt), desc(p.createdAt));
}

type Row = Awaited<ReturnType<typeof getPosts>>[number];

/** One post in the visitor's language (Korean falls back to English, like the rest of the site). */
export function viewPost(locale: Locale, p: Row) {
  const body = pick(locale, p.body, p.bodyVi, p.bodyKo);
  const excerpt = pick(locale, p.excerpt, p.excerptVi, p.excerptKo) || plainStart(body);
  return {
    slug: p.slug,
    title: pick(locale, p.title, p.titleVi, p.titleKo),
    excerpt,
    body,
    cover: p.cover,
    date: p.publishedAt ?? p.createdAt,
    /** rough reading time, 200 words a minute */
    minutes: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
  };
}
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

export const postDate = (locale: Locale, d: Date | string) =>
  new Date(d).toLocaleDateString(locale === "vi" ? "vi-VN" : locale === "ko" ? "ko-KR" : "en-GB", { timeZone: "Asia/Ho_Chi_Minh", day: "numeric", month: "long", year: "numeric" });

/** "5 min read" / "5 phút đọc" / "읽는 시간 5분" */
export const readTime = (locale: Locale, minutes: number) => (locale === "vi" ? `${minutes} phút đọc` : locale === "ko" ? `읽는 시간 ${minutes}분` : `${minutes} min read`);
