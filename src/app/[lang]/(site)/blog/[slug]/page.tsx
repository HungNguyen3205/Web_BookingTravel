import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GdCta, GdPageHero } from "@/components/site/gd/blocks";
import { Icon } from "@/components/site/icons";
import { PostBody } from "@/components/site/post-body";
import { FbPost, PostPhotos } from "@/components/site/post-extras";
import { SiteEffects } from "@/components/site/site-effects";
import { AutoTranslate } from "@/components/site/auto-translate";
import { getCatalog } from "@/lib/catalog";
import { BRAND, isLocale, translator, type Locale } from "@/lib/i18n";
import { href, siteUrl } from "@/lib/market";
import { homeMoved } from "@/lib/blog/home-site";
import { imgPath, smallCopy } from "@/lib/media-url";
import { getPosts, postAt, postDate, readTime, viewPost } from "@/lib/posts";
import { asLocale, pageMeta } from "@/lib/seo";

const FALLBACK_COVER = "places/hoi-an-blog-street.webp";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">) {
  const { lang, slug } = await params;
  await connection();
  const row = postAt(await getPosts(), slug);
  if (!row) return {};
  const post = viewPost(asLocale(lang), row);
  const seo = post.studio?.seo;
  if (!seo) return pageMeta(lang, `/blog/${slug}`, post.title, post.excerpt, post.cover || FALLBACK_COVER);
  // every language that was written has its own address; one that is missing points search engines to the text it shows
  const written = Object.entries(row.studio ?? {}).map(([l, v]) => [l, `/${l}/blog/${v.slug}`]);
  const own = `/${post.bodySource ?? asLocale(lang)}/blog/${post.slug}`;
  const languages = Object.fromEntries(written);
  const meta = pageMeta(lang, `/blog/${post.slug}`, seo.title, seo.description, seo.image?.url ?? FALLBACK_COVER);
  // an own title for Google stands alone: with the brand added it would be cut off
  return { ...meta, title: { absolute: seo.title }, alternates: { canonical: seo.canonical ?? own, ...(written.length > 1 ? { languages: { ...languages, "x-default": languages.en ?? languages.vi } } : {}) }, openGraph: { ...meta.openGraph, type: "article" }, ...(seo.robots === "noindex" ? { robots: { index: false, follow: true } } : {}) };
}

export default function Page({ params }: PageProps<"/[lang]/blog/[slug]">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <PostPage params={params} />
    </Suspense>
  );
}

async function PostPage({ params }: Pick<PageProps<"/[lang]/blog/[slug]">, "params">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const locale: Locale = lang;
  const t = translator(locale);
  const [catalog, rows] = await Promise.all([getCatalog(), getPosts()]);
  const row = postAt(rows, slug);
  if (!row) {
    const moved = await homeMoved(slug);
    if (moved) permanentRedirect(`/${lang}/blog/${moved}`);
    notFound();
  }
  const post = viewPost(locale, row);
  // switching language keeps the old address: go on to the one of this language
  if (post.slug !== slug) redirect(href(locale, "blog", `/${post.slug}`));
  const more = rows
    .filter((p) => p !== row)
    .slice(0, 3)
    .map((p) => viewPost(locale, p));
  const blog = href(locale, "blog");
  const jsonLd = post.studio ? { ...post.studio.jsonLd, ...(post.studio.jsonLd.image ? { image: post.studio.jsonLd.image.map((i) => `${siteUrl}${i}`) } : {}) } : {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: post.photos.length ? post.photos.slice(0, 6).map((p) => `${siteUrl}${imgPath(p)}`) : `${siteUrl}${imgPath(post.cover || FALLBACK_COVER)}`,
    datePublished: new Date(post.date).toISOString(),
    dateModified: new Date(row.updatedAt).toISOString(),
    inLanguage: locale,
    author: { "@type": "Organization", name: BRAND },
    publisher: { "@type": "Organization", name: BRAND },
    mainEntityOfPage: `${siteUrl}${blog}/${slug}`,
  };

  return (
    <div className="gd-page">
      <GdPageHero
        locale={locale}
        image={post.cover || FALLBACK_COVER}
        crumbs={[{ label: t("Home", "Trang chủ", "홈"), href: href(locale, "home") }, { label: t("Blog", "Blog", "블로그"), href: blog }, { label: post.title }]}
        kicker={`${postDate(locale, post.date)} · ${readTime(locale, post.minutes)}`}
        title={<AutoTranslate source={post.titleSource || "en"} target={locale}><span data-auto-translate={post.autoTitle || undefined}>{post.title}</span></AutoTranslate>}
      />
      <article className="gd-sec gb-article">
        <div className="gb-narrow">
          {post.excerpt && (!post.studio || post.studio.hasExcerpt) && <AutoTranslate source={post.excerptSource || "en"} target={locale}><p className="gb-standfirst" data-auto-translate={post.autoExcerpt || undefined}>{post.excerpt}</p></AutoTranslate>}
          {post.studio && (
            <AutoTranslate source={post.bodySource ?? locale} target={locale} allText={post.autoBody}>
              <style>{post.studio.css}</style>
              <div dangerouslySetInnerHTML={{ __html: post.studio.html }} />
            </AutoTranslate>
          )}
          {!post.studio && post.body && <AutoTranslate source={post.bodySource || "en"} target={locale} allText={post.autoBody}><PostBody text={post.body} /></AutoTranslate>}
          <PostPhotos locale={locale} photos={post.photos} title={post.title} />
          {post.fbUrl && <FbPost locale={locale} url={post.fbUrl} />}
          <div className="gb-end">
            <Link className="gd-link" href={blog}>
              <span className="gb-back">
                <Icon name="arrow" />
              </span>
              {t("All stories", "Tất cả bài viết", "전체 글")}
            </Link>
            <Link className="gd-btn" href={href(locale, "consult")}>
              {t("Plan my trip", "Lên lịch trình miễn phí", "무료 일정 상담")} <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <section className="gd-sec is-paper is-tight">
          <div className="gd-wrap">
            <h2 className="gd-title">
              {t("Keep", "Đọc", "다른 글")} <em>{t("reading", "tiếp", "더 보기")}</em>
            </h2>
            <AutoTranslate source="en" target={locale}>
            <div className="gb-grid">
              {more.map((p) => (
                <article key={p.slug} className="gb-card">
                  <div className="gb-cover">
                    {/* eslint-disable-next-line @next/next/no-img-element -- already sized WebP copies */}
                    <img src={smallCopy(imgPath(p.cover || FALLBACK_COVER)) ?? imgPath(p.cover || FALLBACK_COVER)} alt="" loading="lazy" decoding="async" />
                  </div>
                  <div className="gb-card-body">
                    <p className="gb-meta">{postDate(locale, p.date)}</p>
                    <h3>
                      <Link href={`${blog}/${p.slug}`} data-auto-translate={p.autoTitle || undefined} data-translate-source={p.titleSource || undefined}>{p.title}</Link>
                    </h3>
                    <p data-auto-translate={p.autoExcerpt || undefined} data-translate-source={p.excerptSource || undefined}>{p.excerpt}</p>
                  </div>
                </article>
              ))}
            </div>
            </AutoTranslate>
          </div>
        </section>
      )}
      <GdCta locale={locale} settings={catalog.settings} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteEffects />
    </div>
  );
}
