import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GdCta } from "@/components/site/gd/blocks";
import { Icon } from "@/components/site/icons";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";
import { SERVICE_SLUGS, servicePages } from "@/lib/service-pages";
import { categoryLabels } from "@/lib/tour-categories";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/services",
    t("Services – driver-guide, tickets & hotels in Da Nang", "Dịch vụ – tài xế kiêm HDV, vé & khách sạn tại Đà Nẵng", "서비스 – 다낭 드라이버 가이드, 티켓 · 호텔"),
    t(
      "Everything for an easy trip in Da Nang, Hoi An and Hue: an English-speaking driver-guide who plans your day, plus help with tickets and hotels.",
      "Mọi thứ cho chuyến đi nhẹ nhàng ở Đà Nẵng, Hội An và Huế: tài xế kiêm hướng dẫn viên lo trọn lịch trình, cùng hỗ trợ đặt vé và khách sạn.",
      "다낭 · 호이안 · 후에의 편안한 여행: 일정을 책임지는 영어 소통 드라이버 가이드와 티켓 · 호텔 예약 지원.",
    ),
    "gallery/g031.webp",
  );
}

export default function Page({ params }: PageProps<"/[lang]/services">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <ServicesIndex params={params} />
    </Suspense>
  );
}

async function ServicesIndex({ params }: Pick<PageProps<"/[lang]/services">, "params">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const catalog = await getCatalog();
  const locale: Locale = lang;
  const t = translator(locale);
  const tours = href(locale, "tours");

  return (
    <div className="gd-page sv-page">
      <section className="sv-hero is-index">
        <div className="sv-hero-sky" aria-hidden="true">
          <i className="gd-cloud is-a" />
          <i className="gd-cloud is-b" />
        </div>
        <div className="gd-wrap sv-index-head">
          <nav className="gd-crumbs" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
            <span>
              <Link href={href(locale, "home")}>{t("Home", "Trang chủ", "홈")}</Link>
            </span>
            <span>
              <span aria-current="page">{t("Services", "Dịch vụ", "서비스")}</span>
            </span>
          </nav>
          <p className="gd-thero-script">{t("Everything for an easy trip", "Mọi thứ cho chuyến đi nhẹ nhàng", "편안한 여행을 위한 모든 것")}</p>
          <h1>
            {t("Our", "Dịch vụ", "우리의")} <em>{t("services", "của chúng tôi", "서비스")}</em>
          </h1>
          <p className="gd-thero-lead">
            {t(
              "A driver who is also your guide, and help with tickets and hotels — mix them freely around your trip.",
              "Tài xế đồng thời là hướng dẫn viên, cùng hỗ trợ đặt vé và khách sạn — kết hợp tùy ý theo chuyến đi của quý khách.",
              "가이드를 겸하는 기사님과 티켓 · 호텔 예약 지원 — 여행에 맞춰 자유롭게 조합하세요.",
            )}
          </p>
        </div>
        <div className="gd-wrap">
          <ul className="sv-index-grid">
            {SERVICE_SLUGS.map((slug, i) => {
              const p = servicePages[slug];
              return (
                <li key={slug} style={{ ["--i" as string]: i }}>
                  <Link className="sv-index-card" href={href(locale, "services", `/${slug}`)}>
                    <span className="sv-index-img">
                      <Image src={imgPath(p.photos[0])} alt="" fill sizes="(max-width: 720px) 92vw, (max-width: 1100px) 46vw, 300px" priority={i < 2} />
                    </span>
                    <span className="sv-index-body">
                      <span className="sv-promise-ico">
                        <Icon name={p.icon} />
                      </span>
                      <small>0{i + 1}</small>
                      <b>{p.name[locale]}</b>
                      <span>{p.short[locale]}</span>
                      <em>
                        {t("Discover", "Khám phá", "자세히")} <Icon name="arrow" />
                      </em>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="gd-sec is-tight">
        <div className="gd-wrap">
          <p className="gd-kicker">{t("Or start from a journey", "Hoặc bắt đầu từ một hành trình", "또는 여정에서 시작하기")}</p>
          <div className="sv-others">
            {(["day", "multi"] as const).map((c) => (
              <Link key={c} className="sv-other" href={`${tours}?cat=${c}`}>
                <span className="sv-promise-ico">
                  <Icon name={c === "day" ? "sun" : "route"} />
                </span>
                <span>
                  <b>{categoryLabels[c][locale]}</b>
                  <small>{t("See the tours", "Xem các tour", "투어 보기")}</small>
                </span>
                <Icon name="arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <GdCta locale={locale} settings={catalog.settings} image="gallery/g017.webp" />
      <SiteEffects />
    </div>
  );
}
