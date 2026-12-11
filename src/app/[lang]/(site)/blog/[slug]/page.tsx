import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GdCta, GdPageHero } from "@/components/site/gd/blocks";
import { Icon } from "@/components/site/icons";
import { PostBody } from "@/components/site/post-body";
import { FbPost, PostPhotos } from "@/components/site/post-extras";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { BRAND, isLocale, translator, type Locale } from "@/lib/i18n";
import { href, siteUrl } from "@/lib/market";
import { imgPath } from "@/lib/media-url";
import { getPosts, postDate, readTime, viewPost } from "@/lib/posts";
import { asLocale, pageMeta } from "@/lib/seo";

const FALLBACK_COVER = "places/hoi-an-river.jpg";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">) {
  const { lang, slug } = await params;
  await connection();
  const row = (await getPosts()).find((p) => p.slug === slug);
  if (!row) return {};
  const post = viewPost(asLocale(lang), row);
  return pageMeta(lang, `/blog/${slug}`, post.title, post.excerpt, post.cover || FALLBACK_COVER);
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
  const row = rows.find((p) => p.slug === slug);
  if (!row) notFound();
  const post = viewPost(locale, row);
  const more = rows
    .filter((p) => p.slug !== slug)
    .slice(0, 3)
    .map((p) => viewPost(locale, p));
  const blog = href(locale, "blog");
  const jsonLd = {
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
        title={post.title}
      />
      <article className="gd-sec gb-article">
        <div className="gb-narrow">
          {post.excerpt && <p className="gb-standfirst">{post.excerpt}</p>}
          {post.body && <PostBody text={post.body} />}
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
            <div className="gb-grid">
              {more.map((p) => (
                <article key={p.slug} className="gb-card">
                  <div className="gb-cover">
                    {/* eslint-disable-next-line @next/next/no-img-element -- already sized WebP copies */}
                    <img src={imgPath(p.cover || FALLBACK_COVER).replace(/^(\/media\/.+)\.webp$/, "$1.sm.webp")} alt="" loading="lazy" decoding="async" />
                  </div>
                  <div className="gb-card-body">
                    <p className="gb-meta">{postDate(locale, p.date)}</p>
                    <h3>
                      <Link href={`${blog}/${p.slug}`}>{p.title}</Link>
                    </h3>
                    <p>{p.excerpt}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      <GdCta locale={locale} settings={catalog.settings} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteEffects />
    </div>
  );
}
