import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GdCta, GdPageHero } from "@/components/site/gd/blocks";
import { Icon } from "@/components/site/icons";
import { SiteEffects } from "@/components/site/site-effects";
import { AutoTranslate } from "@/components/site/auto-translate";
import { getCatalog } from "@/lib/catalog";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { imgPath } from "@/lib/media-url";
import { getPosts, postDate, readTime, viewPost } from "@/lib/posts";
import { asLocale, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/blog",
    t("Travel blog – Da Nang, Hoi An & Hue tips from a local driver-guide", "Blog du lịch – kinh nghiệm Đà Nẵng, Hội An, Huế từ tài xế kiêm HDV", "여행 블로그 – 현지 드라이버 가이드의 다낭 · 호이안 · 후에 팁"),
    t(
      "Local tips, route ideas and honest advice for Central Vietnam, written by the team that drives these roads every day.",
      "Kinh nghiệm thực tế, gợi ý lộ trình và lời khuyên chân thành cho chuyến đi miền Trung, từ những người chạy cung đường này mỗi ngày.",
      "매일 이 길을 달리는 팀이 전하는 베트남 중부 여행 팁과 추천 코스.",
    ),
    "places/hoi-an-river.jpg",
  );
}

export default function Page({ params }: PageProps<"/[lang]/blog">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <BlogPage params={params} />
    </Suspense>
  );
}

async function BlogPage({ params }: Pick<PageProps<"/[lang]/blog">, "params">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const locale: Locale = lang;
  const t = translator(locale);
  const [catalog, rows] = await Promise.all([getCatalog(), getPosts()]);
  const posts = rows.map((p) => viewPost(locale, p));
  const [first, ...rest] = posts;

  return (
    <div className="gd-page">
      <GdPageHero
        locale={locale}
        image="places/hoi-an-river.jpg"
        crumbs={[{ label: t("Home", "Trang chủ", "홈"), href: href(locale, "home") }, { label: t("Blog", "Blog", "블로그") }]}
        kicker={t("Travel journal", "Nhật ký hành trình", "여행 저널")}
        title={
          <>
            {t("Stories & tips", "Chuyện & kinh nghiệm", "길 위에서 전하는")} <em>{t("from the road", "từ những cung đường", "이야기와 팁")}</em>
          </>
        }
        lead={t(
          "Route ideas, the best times to go and small local secrets — from the people who drive Central Vietnam every day.",
          "Gợi ý lộ trình, thời điểm đẹp nhất và những bí quyết nhỏ của người địa phương — từ đội ngũ chạy khắp miền Trung mỗi ngày.",
          "코스 아이디어, 가장 좋은 시기, 현지인만 아는 작은 비밀 — 매일 베트남 중부를 달리는 사람들이 전합니다.",
        )}
      />
      <section className="gd-sec gb-sec">
        <div className="gd-wrap">
          <AutoTranslate source="en" target={locale}>
          {!first ? (
            <p className="gb-empty">{t("The first stories are on their way.", "Những bài viết đầu tiên sắp ra mắt.", "첫 번째 이야기가 곧 올라옵니다.")}</p>
          ) : (
            <>
              <article className="gb-card is-lead">
                <PostCover src={first.cover} sizes="(max-width: 900px) 92vw, 720px" eager />
                <div className="gb-card-body">
                  <p className="gb-meta">
                    {postDate(locale, first.date)} · {readTime(locale, first.minutes)}
                  </p>
                  <h2>
                    <Link href={href(locale, "blog", `/${first.slug}`)} data-auto-translate={first.autoTitle || undefined} data-translate-source={first.titleSource || undefined}>{first.title}</Link>
                  </h2>
                  <p data-auto-translate={first.autoExcerpt || undefined} data-translate-source={first.excerptSource || undefined}>{first.excerpt}</p>
                  <span className="gd-link">
                    {t("Read the story", "Đọc bài viết", "글 읽기")} <Icon name="arrow" />
                  </span>
                </div>
              </article>
              {rest.length > 0 && (
                <div className="gb-grid">
                  {rest.map((p) => (
                    <article key={p.slug} className="gb-card">
                      <PostCover src={p.cover} sizes="(max-width: 720px) 92vw, (max-width: 1100px) 46vw, 400px" />
                      <div className="gb-card-body">
                        <p className="gb-meta">
                          {postDate(locale, p.date)} · {readTime(locale, p.minutes)}
                        </p>
                        <h3>
                        <Link href={href(locale, "blog", `/${p.slug}`)} data-auto-translate={p.autoTitle || undefined} data-translate-source={p.titleSource || undefined}>{p.title}</Link>
                        </h3>
                        <p data-auto-translate={p.autoExcerpt || undefined} data-translate-source={p.excerptSource || undefined}>{p.excerpt}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
          </AutoTranslate>
        </div>
      </section>
      <GdCta locale={locale} settings={catalog.settings} image="places/road-trip-2.jpg" />
      <SiteEffects />
    </div>
  );
}

/** Cover photo: database photos come in two sizes (…webp / …sm.webp); files in /public are used as they are. */
function PostCover({ src, sizes, eager = false }: { src: string | null; sizes: string; eager?: boolean }) {
  const url = imgPath(src || "places/hoi-an-blog-street.webp");
  const small = url.startsWith("/media/") ? url.replace(/\.webp$/, ".sm.webp") : null;
  return (
    <div className="gb-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- already sized WebP copies */}
      <img src={url} srcSet={small ? `${small} 760w, ${url} 2000w` : undefined} sizes={small ? sizes : undefined} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />
    </div>
  );
}
