import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BookingPanel, PageHero, SectionHead } from "@/components/site/blocks";
import { cssVars } from "@/components/site/hero-art";
import { Icon } from "@/components/site/icons";
import { Journey } from "@/components/site/journey";
import { Faq } from "@/components/site/faq";
import { VideoReel } from "@/components/site/video-reel";
import { TourCard } from "@/components/site/tours";
import { getCatalog } from "@/lib/catalog";
import { customerTourById } from "@/lib/customer-tours";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { contactLinks, href, marketFor, section, YEARS_EXPERIENCE } from "@/lib/market";
import { asLocale, pageMeta, tourJsonLd } from "@/lib/seo";
import { tourDetails } from "@/lib/tour-details";
import { l3, viewDays, viewService, viewServices } from "@/lib/views";

export async function generateMetadata({ params }: PageProps<"/[lang]/tours/[id]">) {
  const { lang, id } = await params;
  await connection();
  const locale = asLocale(lang);
  const row = (await getCatalog()).services.find((s) => s.id === id);
  if (!row) return {};
  const s = viewService(locale, row);
  return pageMeta(lang, `/tours/${id}`, s.name, s.description, s.image);
}

export default function Page({ params }: PageProps<"/[lang]/tours/[id]">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <TourPage params={params} />
    </Suspense>
  );
}

async function TourPage({ params }: { params: PageProps<"/[lang]/tours/[id]">["params"] }) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const catalog = await getCatalog();
  const row = catalog.services.find((s) => s.id === id);
  if (!row) notFound();

  const locale: Locale = lang;
  const t = translator(locale);
  const s = viewService(locale, row);
  const detail = tourDetails[id];
  const customer = customerTourById.get(id);
  const days = viewDays(locale, catalog.allItinerary.filter((day) => day.serviceId === id));
  const multiDay = customer != null && customer.days != null && customer.days > 1;
  const stops = days.length
    ? days.map((day) => ({ name: day.title, text: day.details, image: day.image }))
    : customer ? [] : (detail?.stops ?? []).map((stop) => ({ name: l3(locale, stop.name), text: l3(locale, stop.text), image: undefined as string | undefined }));
  const matchesCustomerCopy = customer != null && s.name === l3(locale, customer.name) && s.description === l3(locale, customer.description);
  const overview = detail && (!customer || matchesCustomerCopy)
    ? l3(locale, detail.overview) : s.description;
  const includesNote = matchesCustomerCopy && customer.includesNote ? l3(locale, customer.includesNote) : null;
  const whyChoose = matchesCustomerCopy ? customer.whyChoose : [];
  const storyQuote = matchesCustomerCopy ? customer.quote : null;
  const related = viewServices(locale, catalog.services)
    .filter((o) => o.id !== id && o.type === s.type)
    .slice(0, 4);
  const links = contactLinks(catalog.settings);
  const primary = marketFor(locale).channels[0];
  const primaryHref =
    primary === "whatsapp"
      ? `${links.whatsapp}?text=${encodeURIComponent(`${s.name} (${s.duration})\n${t("Hello Mr. Lam, I would like a free personalized itinerary and quotation for this private tour.", "Xin chào anh Lâm, tôi muốn nhận lịch trình chi tiết và báo giá riêng cho hành trình này.", "안녕하세요 람 기사님, 이 프라이빗 투어 일정과 견적을 문의드립니다.")}`)}`
      : links[primary];

  const facts: [string, string][] = [
    [t("Duration", "Thời lượng", "소요 시간"), s.duration],
    [t("Format", "Hình thức", "형태"), t("100% Private — your group only", "100% đi riêng — không ghép đoàn", "100% 단독 — 우리 일행만")],
    [t("Vehicle", "Xe riêng", "차량"), t("4, 7 or 16 modern seats", "4, 7 hoặc 16 chỗ đời mới", "4 · 7 · 16인승 전용 차량")],
    ...(s.type === "tour"
      ? [
          [t("Driver-Guide", "Tài xế kiêm HDV", "드라이버 가이드"), t(`English-speaking · ${YEARS_EXPERIENCE}+ yrs exp.`, `Kiêm HDV tiếng Anh · ${YEARS_EXPERIENCE}+ năm`, `영어 소통 · 경력 ${YEARS_EXPERIENCE}년+`)] as [string, string],
          [t("Support", "Hỗ trợ thêm", "추가 지원"), t("Hotels, tickets & land services", "Đặt khách sạn, vé & trải nghiệm", "호텔 · 티켓 · 현지 수배 지원")] as [string, string],
        ]
      : []),
    [t("Shopping", "Mua sắm", "쇼핑 정책"), t("No forced shopping stops", "Không ép mua sắm", "쇼핑 강요 없음")],
    [t("Price", "Giá", "가격"), s.price != null ? `${s.price.toLocaleString("vi-VN")} VND` : t("Personal quote", "Nhận báo giá riêng", "맞춤 견적")],
    [t("Payment", "Thanh toán", "결제"), t("No deposit · pay on the last day", "Không cọc · trả ngày cuối", "선금 없음 · 마지막 날 결제")],
  ];

  return (
    <>
      <PageHero
        image={s.image}
        eyebrow={s.type === "tour" ? t("PRIVATE TOUR", "TOUR RIÊNG", "프라이빗 투어") : t("PRIVATE CAR", "XE RIÊNG", "전용 차량")}
        title={s.name}
        lead={s.description}
        crumbs={[
          { label: t("Home", "Trang chủ", "홈"), href: href(locale, "home") },
          { label: t("Tours", "Tour", "투어"), href: section(locale, "tours") },
          { label: s.name },
        ]}
      >
        <div className="hero-cta">
          <a className="button glow" href="#booking">
            {t("Request this tour", "Đặt tour này", "이 투어 문의하기")} <Icon name="arrow" />
          </a>
        </div>
      </PageHero>

      <section className="section detail">
        <div className="detail-main">
          {(detail || overview || stops.length > 0) && (
            <>
              <p className="eyebrow reveal">{t("OVERVIEW", "TỔNG QUAN", "투어 소개")}</p>
              <p className="detail-lead reveal">{overview}</p>
              {includesNote && (
                <div className="tour-callout reveal">
                  <Icon name="shield" />
                  <p>{includesNote}</p>
                </div>
              )}
              {detail && (
                <div className="chips reveal">
                  {detail.bestFor.map((b, i) => (
                    <span key={i} className="tag">
                      {locale === "ko" ? "#" : ""}
                      {l3(locale, b)}
                    </span>
                  ))}
                </div>
              )}
              {stops.length > 0 && (
                <>
                  <h2 className="detail-h reveal">
                    {multiDay ? t("Day by day", "Lịch trình từng ngày", "일자별 일정") : s.type === "tour" ? t("Your special journey", "Lộ trình trải nghiệm", "상세 코스") : t("How it works", "Cách thức", "이용 방법")}
                  </h2>
                  <ol className="timeline">
                    {stops.map((stop, i) => (
                      <li key={i} className="reveal" style={cssVars({ "--d": `${i * 70}ms` })}>
                        <span className="tl-dot">{String(i + 1).padStart(2, "0")}</span>
                        <div className="tl-body">
                          <b>{stop.name}</b>
                          <p>{stop.text}</p>
                        </div>
                        {stop.image ? (
                          <span className="tl-thumb">
                            <Image src={`/images/${stop.image}`} alt={stop.name} fill sizes="120px" />
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </>
              )}
              {whyChoose.length > 0 && (
                <>
                  <h2 className="detail-h reveal">
                    {t("Why travel with us", "Vì sao nên chọn hành trình này", "이 투어를 선택하는 이유")}
                  </h2>
                  <div className="highlights tour-why-grid">
                    {whyChoose.map((item, i) => (
                      <article key={i} className="reveal" style={cssVars({ "--d": `${(i % 2) * 70}ms` })}>
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        <h3>{l3(locale, item.title)}</h3>
                        <p>{l3(locale, item.body)}</p>
                      </article>
                    ))}
                  </div>
                </>
              )}
              {storyQuote && (
                <div className="tour-story-quote reveal">
                  <p className="eyebrow">{t("OUR PHILOSOPHY", "CẢM HỨNG HÀNH TRÌNH", "여행의 철학")}</p>
                  <h3>{l3(locale, storyQuote.heading)}</h3>
                  <p>{l3(locale, storyQuote.body)}</p>
                </div>
              )}
            </>
          )}
          <div className="note reveal">
            <Icon name="chat" />
            <p>
              {t(
                "Times and stops are flexible — tell us what you love and we adjust. Your quote states clearly what is included before you confirm.",
                "Giờ giấc và điểm dừng đều linh hoạt — cho chúng tôi biết bạn thích gì để điều chỉnh. Báo giá ghi rõ những gì đã bao gồm trước khi bạn xác nhận.",
                "시간과 코스는 자유롭게 바꿀 수 있어요. 원하시는 걸 말씀해 주세요. 확정 전에 포함 사항을 견적서에 분명히 적어 드립니다.",
              )}
            </p>
          </div>
        </div>
        <aside className="detail-side">
          <div className="facts reveal">
            <h3>{t("At a glance", "Thông tin nhanh", "한눈에 보기")}</h3>
            <dl>
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <a className="button wide" href="#booking">
              {t("Get my quote", "Nhận báo giá", "견적 받기")}
            </a>
            <a className="ghost-dark wide" href={primaryHref} target={primary === "phone" ? undefined : "_blank"} rel="noopener">
              {primary === "zalo" ? "Zalo" : "WhatsApp"} · {catalog.settings.phone}
            </a>
          </div>
        </aside>
      </section>

      {days.length > 1 && (
        <section className="journey">
          <div className="journey-glow" />
          <div className="section">
            <SectionHead
              eyebrow={t("VISUAL ITINERARY", "KHÁM PHÁ TỪNG CHẶNG", "여정 미리보기")}
              title={multiDay ? s.duration : s.name}
            />
            <Journey locale={locale} days={days} unit={multiDay ? "day" : "stop"} />
          </div>
        </section>
      )}

      <section className="video-sec">
        <div className="section">
          <VideoReel locale={locale} />
        </div>
      </section>

      <BookingPanel locale={locale} catalog={catalog} service={id} />

      <section className="section">
        <Faq locale={locale} />
      </section>

      {related.length > 0 && (
        <section className="section">
          <SectionHead
            eyebrow={t("YOU MAY ALSO LIKE", "CÓ THỂ BẠN THÍCH", "함께 보면 좋은 투어")}
            title={t("More private trips", "Thêm chuyến đi riêng", "다른 프라이빗 투어")}
            aside={
              <Link className="link-btn" href={section(locale, "tours")}>
                {t("All tours", "Tất cả tour", "전체 투어")} <Icon name="arrow" />
              </Link>
            }
          />
          <div className="cards">
            {related.map((o, i) => (
              <TourCard key={o.id} locale={locale} service={o} delay={i * 90} />
            ))}
          </div>
        </section>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(tourJsonLd(locale, s, stops, catalog.settings)) }}
      />
    </>
  );
}
