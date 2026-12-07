import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GdCta, GdPageHero } from "@/components/site/gd/blocks";
import { TourExplorer } from "@/components/site/gd/tour-explorer";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { href, YEARS_EXPERIENCE } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";
import { destinationOptions, isFilterDestination, isTourCategory, toCardData } from "@/lib/tour-catalog";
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
  await connection();
  const catalog = await getCatalog();
  const locale: Locale = lang;
  const t = translator(locale);
  const tours = viewServices(locale, catalog.services).map((s) => toCardData(locale, s));
  const cat = isTourCategory(query.cat) ? query.cat : "all";
  const dest = isFilterDestination(query.dest) ? query.dest : "";

  const stats: [string, string][] = [
    [String(tours.length), t("Private journeys", "Hành trình riêng", "프라이빗 여행")],
    [`${YEARS_EXPERIENCE}+`, t("Years of experience", "Năm kinh nghiệm", "년 경력")],
    ["4 – 16", t("Seats, private car", "Chỗ — xe riêng", "인승 전용 차량")],
    ["0₫", t("Deposit", "Đặt cọc", "선금")],
  ];

  return (
    <div className="gd-page">
      <GdPageHero
        image="places/hoi-an.jpg"
        crumbs={[{ label: t("Home", "Trang chủ", "홈"), href: href(locale, "home") }, { label: t("Tours", "Tour", "투어") }]}
        kicker={t("Tours · Transfers · Tailor-made", "Tour • Xe riêng • Theo yêu cầu", "투어 · 차량 · 맞춤 여행")}
        title={
          <>
            {t("Discover Central Vietnam", "Khám phá miền Trung", "베트남 중부를")} <em>{t("your way", "theo cách của bạn", "나만의 방식으로")}</em>
          </>
        }
        lead={t(
          "Every journey is private — your car, your driver-guide, your pace. Pick a ready-made route or let us design one for you.",
          "Mọi hành trình đều đi riêng — xe riêng, tài xế kiêm HDV riêng, nhịp độ của riêng quý khách. Chọn lộ trình có sẵn hoặc để chúng tôi thiết kế riêng.",
          "모든 여행은 프라이빗 — 전용 차량, 전담 드라이버 가이드, 나만의 속도. 준비된 코스를 고르거나 맞춤 일정을 요청하세요.",
        )}
      />

      <TourExplorer locale={locale} tours={tours} destinations={destinationOptions(locale)} initialCat={cat} initialDest={dest} />

      <section className="gd-sec is-tight is-paper">
        <div className="gd-wrap">
          <div className="gd-stats" style={{ marginTop: 0 }}>
            {stats.map(([n, label]) => (
              <div key={label} className="gd-stat">
                <strong>{n}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <GdCta locale={locale} settings={catalog.settings} image="places/hai-van-pass.jpg" />
      <SiteEffects />
    </div>
  );
}
