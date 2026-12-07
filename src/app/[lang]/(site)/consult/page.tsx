import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GdFaq, GdHead, GdPageHero } from "@/components/site/gd/blocks";
import { ConsultWizard } from "@/components/site/gd/consult-wizard";
import { SiteEffects } from "@/components/site/site-effects";
import { todayInVietnam } from "@/lib/booking";
import { getCatalog } from "@/lib/catalog";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { contactLinks, href } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";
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
  const { tour } = await searchParams;
  await connection();
  const catalog = await getCatalog();
  const locale: Locale = lang;
  const t = translator(locale);
  const services = viewServices(locale, catalog.services);
  const links = contactLinks(catalog.settings);
  const steps: [string, string][] = [
    [t("Share your plans", "Chia sẻ kế hoạch", "일정 알려주기"), t("Five short questions, about a minute.", "5 câu hỏi ngắn, khoảng 1 phút.", "짧은 질문 5개, 약 1분.")],
    [t("Receive your plan", "Nhận lịch trình & báo giá", "일정 · 견적 받기"), t("Mr. Lam replies with a personal itinerary and price.", "Anh Lâm gửi lịch trình và giá riêng cho quý khách.", "람 기사님이 맞춤 일정과 가격을 보내드려요.")],
    [t("Travel, pay last day", "Lên đường, trả ngày cuối", "여행 후 마지막 날 결제"), t("No deposit, no hidden fees.", "Không cọc, không phí ẩn.", "선금도 숨은 비용도 없어요.")],
  ];

  return (
    <div className="gd-page">
      <GdPageHero
        image="places/hoi-an-river.jpg"
        crumbs={[{ label: t("Home", "Trang chủ", "홈"), href: href(locale, "home") }, { label: t("Free consultation", "Tư vấn miễn phí", "무료 상담") }]}
        kicker={t("Free consultation", "Tư vấn miễn phí", "무료 상담")}
        title={
          <>
            {t("Design your trip", "Thiết kế chuyến đi", "나만의 여행을")} <em>{t("with a local", "cùng người bản địa", "현지인과 함께")}</em>
          </>
        }
        lead={t(
          "Tell us who is travelling and what you love — we reply with a personal plan. No deposit, pay on the last day.",
          "Cho chúng tôi biết quý khách đi cùng ai và thích điều gì — chúng tôi gửi lịch trình riêng. Không cọc, thanh toán ngày cuối.",
          "누구와 함께, 무엇을 좋아하는지 알려주세요. 맞춤 일정으로 답해 드려요. 선금 없이 마지막 날 결제.",
        )}
      />

      <section className="gd-sec">
        <div className="gd-wrap">
          <div className="gd-why" style={{ marginBottom: "clamp(40px,4vw,60px)", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
            {steps.map(([title, body], i) => (
              <article key={title} style={{ background: "var(--gd-paper)", borderColor: "var(--gd-line)" }}>
                <b>0{i + 1}</b>
                <h3 style={{ color: "var(--gd-navy)" }}>{title}</h3>
                <p style={{ color: "var(--gd-muted)" }}>{body}</p>
              </article>
            ))}
          </div>
          <ConsultWizard
            locale={locale}
            minDate={todayInVietnam()}
            initialService={typeof tour === "string" ? tour : ""}
            services={services.map((s) => ({ id: s.id, label: s.name }))}
            contact={{ whatsapp: links.whatsapp, zalo: links.zalo, phone: catalog.settings.phone, phoneHref: links.phone }}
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
