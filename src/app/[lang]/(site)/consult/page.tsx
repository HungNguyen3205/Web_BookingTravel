import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { GdFaq, GdHead } from "@/components/site/gd/blocks";
import { ConsultWizard } from "@/components/site/gd/consult-wizard";
import { SiteEffects } from "@/components/site/site-effects";
import { todayInVietnam } from "@/lib/booking";
import { getCatalog } from "@/lib/catalog";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { contactLinks, href } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";
import { isTourFormat } from "@/lib/tour-formats";
import { viewServices } from "@/lib/views";

export async function generateMetadata({ params }: PageProps<"/[lang]/consult">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/consult",
    t("Free trip consultation", "Tư vấn lịch trình miễn phí", "무료 여행 상담"),
    t(
      "Answer five quick questions and receive a personal itinerary and price for your private trip in Central Vietnam.",
      "Trả lời 5 câu hỏi nhanh để nhận lịch trình và báo giá riêng cho chuyến đi miền Trung của quý khách.",
      "5가지 질문에 답하고 베트남 중부 프라이빗 여행의 맞춤 일정과 견적을 받아보세요.",
    ),
    "places/hoi-an-river.jpg",
  );
}

export default function Page({ params, searchParams }: PageProps<"/[lang]/consult">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <ConsultPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ConsultPage({ params, searchParams }: Pick<PageProps<"/[lang]/consult">, "params" | "searchParams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { tour, format } = await searchParams;
  await connection();
  const catalog = await getCatalog();
  const locale: Locale = lang;
  const t = translator(locale);
  const services = viewServices(locale, catalog.services);
  const links = contactLinks(catalog.settings);

  return (
    <div className="gd-page">
      <section className="cw-sec is-hero">
        <div className="gd-wrap">
          <ConsultWizard
            locale={locale}
            minDate={todayInVietnam()}
            initialService={typeof tour === "string" ? tour : ""}
            initialFormat={isTourFormat(format) ? format : "private"}
            services={services.map((s) => ({ id: s.id, label: s.name }))}
            contact={{ whatsapp: links.whatsapp, zalo: links.zalo, phone: catalog.settings.phone, phoneHref: links.phone }}
            crumbs={
              <nav className="gd-crumbs cw-crumbs" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
                <span>
                  <Link href={href(locale, "home")}>{t("Home", "Trang chủ", "홈")}</Link>
                </span>
                <span>
                  <span aria-current="page">{t("Free consultation", "Tư vấn miễn phí", "무료 상담")}</span>
                </span>
              </nav>
            }
          />
        </div>
      </section>

      <section className="gd-sec is-paper">
        <div className="gd-wrap" style={{ maxWidth: 900 }}>
          <GdHead kicker={t("Good to know", "Câu hỏi thường gặp", "자주 묻는 질문")} title={t("Before you book", "Trước khi đặt", "예약 전 확인하세요")} />
          <GdFaq locale={locale} />
        </div>
      </section>
      <SiteEffects />
    </div>
  );
}
