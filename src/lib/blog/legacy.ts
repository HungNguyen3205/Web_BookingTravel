import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { accessList, need, notFound, type StudioUser } from "./access";
import { createArticle } from "./articles";
import { figure, para, type DocNode } from "./doc";
import { importLibraryPhoto } from "./media";
import { markdownToBlocks } from "./markdown";

/** Old-style posts (table posts) → a studio draft. The old post stays online, untouched, until the new article is published. */
export async function convertLegacyPost(user: StudioUser, postId: string): Promise<string> {
  const home = (await accessList(user)).find((x) => x.site.isHome);
  if (!home) throw notFound();
  need(home, "write");
  const [known] = await db.select({ id: schema.articles.id }).from(schema.articles).where(eq(schema.articles.legacyPostId, postId));
  if (known) return known.id;
  const [post] = await db.select().from(schema.posts).where(eq(schema.posts.id, postId));
  if (!post) throw notFound("Không tìm thấy bài viết.");
  const source = post.bodyVi || post.body;
  // photos in the database keep their place; a file of the old website becomes an empty place naming the file
  const asset = async (path: string | null) => {
    const id = /^\/media\/([0-9a-f]{16})\//.exec(path ?? "")?.[1];
    return id ? importLibraryPhoto(home, id).catch(() => null) : null;
  };
  const paths = [...source.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1]).concat(post.photos);
  const found = new Map<string, Awaited<ReturnType<typeof asset>>>();
  for (const p of new Set(paths)) found.set(p, await asset(p));
  const place = (caption: string, path: string) => figure({ assetId: found.get(path)?.id ?? null, caption, alt: caption || found.get(path)?.alt || "", hint: found.get(path) ? "" : `Ảnh cũ: ${path}`.slice(0, 200) });
  const content: DocNode[] = markdownToBlocks(source, { image: place });
  if (post.photos.length) content.push({ type: "gallery", attrs: { columns: post.photos.length > 2 ? 3 : 2, ratio: "4:3", fit: "cover", items: post.photos.slice(0, 30).map((p) => place("", p).attrs) } });
  if (post.fbUrl) content.push({ type: "cta", attrs: { label: "Xem bài viết trên Facebook", url: post.fbUrl, note: "", align: "center" } });
  const cover = await asset(post.cover);
  const article = await createArticle(
    home,
    { title: post.titleVi || post.title, excerpt: post.excerptVi || post.excerpt || "", slug: post.slug, coverAssetId: cover?.id ?? null, contentJson: { type: "doc", content: content.length ? content : [para()] } },
    { legacyPostId: post.id },
  );
  return article.id;
}
