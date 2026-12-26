import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { imgPath, smallCopy } from "@/lib/media-url";
import { postDate, readTime, type PostView } from "@/lib/posts";

/** Cover photo: stored photos come in two sizes; files in /public are used as they are. */
export function PostCover({ src, sizes, eager = false }: { src: string | null; sizes: string; eager?: boolean }) {
  const url = imgPath(src || "places/hoi-an-blog-street.webp");
  const small = smallCopy(url);
  return (
    <div className="gb-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized WebP copies */}
      <img src={url} srcSet={small ? `${small} 760w, ${url} 2000w` : undefined} sizes={small ? sizes : undefined} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />
    </div>
  );
}

/** One post in a grid: /blog, the home page. Inside <AutoTranslate>, untranslated text is translated in the browser. */
export function PostCard({ post: p, locale }: { post: PostView; locale: Locale }) {
  return (
    <article className="gb-card">
      <PostCover src={p.cover} sizes="(max-width: 720px) 92vw, (max-width: 1100px) 46vw, 400px" />
      <div className="gb-card-body">
        <p className="gb-meta">
          {postDate(locale, p.date)} · {readTime(locale, p.minutes)}
        </p>
        <h3>
          <Link href={href(locale, "blog", `/${p.slug}`)} data-auto-translate={p.autoTitle || undefined} data-translate-source={p.titleSource || undefined}>
            {p.title}
          </Link>
        </h3>
        <p data-auto-translate={p.autoExcerpt || undefined} data-translate-source={p.excerptSource || undefined}>
          {p.excerpt}
        </p>
      </div>
    </article>
  );
}
