import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { GdCta } from "@/components/site/gd/blocks";
import { TourExplorer } from "@/components/site/gd/tour-explorer";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { getGuideViews } from "@/lib/guides";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { href, YEARS_EXPERIENCE } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";
import { destinationOptions, isFilterDestination, parseDuration, toCardData, uniqueTourCardImages } from "@/lib/tour-catalog";
import { viewServices } from "@/lib/views";

export async function generateMetadata({ params }: PageProps<"/[lang]/tours">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/tours",
    t("Private tours & transfers in Da Nang, Hoi An and Hue", "Tour riêng & xe đưa đón Đà Nẵng – Hội An – Huế", "다낭 · 호이안 · 후에 프라이빗 투어 & 차량"),
    t(
      "Browse private day tours, multi-day journeys and car transfers with an English-speaking driver-guide. No deposit, pay on the last day.",
      "Tour trong ngày, hành trình nhiều ngày và xe đưa đón riêng cùng tài xế kiêm hướng dẫn viên. Không cọc, thanh toán ngày cuối.",
      "영어 소통 드라이버 가이드와 함께하는 데이 투어, 다일 여행, 전용 차량. 선금 없이 마지막 날 결제.",
    ),
    "places/hoi-an.jpg",
  );
}

export default function Page({ params, searchParams }: PageProps<"/[lang]/tours">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <ToursPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ToursPage({ params, searchParams }: Pick<PageProps<"/[lang]/tours">, "params" | "searchParams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const query = await searchParams;
  // the join-in daily tours have their own page now (owner, 2026-12-21); old ?cat=join links go there
  if (query.cat === "join") redirect(href(lang, "joinTours"));
  await connection();
  const locale: Locale = lang;
  const [catalog, guides] = await Promise.all([getCatalog(), getGuideViews(locale)]);
  const t = translator(locale);
  // private tours only: the join-in daily tours (tour ghép) have their own page, /join-tours
  const tours = uniqueTourCardImages(
    viewServices(locale, catalog.services.filter((s) => !s.joinTour)).map((s) => toCardData(locale, s)),
    catalog.allItinerary,
  );
  const duration = parseDuration(query.cat, query.days);
  const dest = isFilterDestination(query.dest) ? query.dest : "";
  // Hero: the destination posters (guides with a poster or stop photo), each one a tour filter.
  const posters = guides.flatMap((g) => (g.cover && isFilterDestination(g.id) ? [{ slug: g.id, name: g.name, photo: g.cover }] : []));

  const stats: [string, string][] = [
    [String(tours.length), t("Private journeys", "Hành trình riêng", "프라이빗 여행")],
    [`${YEARS_EXPERIENCE}+`, t("Years of experience", "Năm kinh nghiệm", "년 경력")],
    ["4 – 16", t("Seats, private car", "Chỗ — xe riêng", "인승 전용 차량")],
    ["0₫", t("Deposit", "Đặt cọc", "선금")],
  ];

  return (
    <div className="gd-page">
      <TourExplorer
        key={`${duration}|${dest}|${typeof query.q === "string" ? query.q : ""}`}
        locale={locale}
        tours={tours}
        destinations={destinationOptions(locale)}
        posters={posters}
        initialDuration={duration}
        initialDest={dest}
        initialQuery={typeof query.q === "string" ? query.q.trim().slice(0, 120) : ""}
        intro={
          <>
            <nav className="gd-crumbs" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
              <span>
                <Link href={href(locale, "home")}>{t("Home", "Trang chủ", "홈")}</Link>
              </span>
              <span>
                <span aria-current="page">{t("Tours", "Tour", "투어")}</span>
              </span>
            </nav>
            <p className="gd-thero-script">{t("Where shall we go?", "Mình đi đâu nhỉ?", "어디로 떠나볼까요?")}</p>
            <h1>
              {t("Private journeys", "Những hành trình", "중부 베트남의")} <em>{t("across Central Vietnam", "riêng giữa miền Trung", "프라이빗 여정")}</em>
            </h1>
            <p className="gd-thero-lead">
              {t(
                "From the misty Hai Van Pass to Hoi An's lantern river — your own car, your own driver-guide, at your own pace. Pick a destination, or let us plan a new route just for you.",
                "Từ đèo Hải Vân mờ sương đến dòng sông đèn lồng Hội An — xe riêng, tài xế kiêm HDV riêng, nhịp đi của riêng quý khách. Chọn một điểm đến, hoặc để chúng tôi thiết kế cho quý khách một hành trình mới.",
                "안개 낀 하이반 고개부터 등불이 흐르는 호이안까지 — 전용 차량과 전담 드라이버 가이드, 나만의 속도로. 여행지를 고르거나 새로운 여정을 요청하세요.",
              )}
            </p>
            <dl className="gd-thero-stats">
              {stats.map(([n, label]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{n}</dd>
                </div>
              ))}
            </dl>
          </>
        }
      />

      <GdCta locale={locale} settings={catalog.settings} image="places/da-nang-coastal-road.webp" />
      <SiteEffects />
    </div>
  );
}
