import { inArray } from "drizzle-orm";
import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GdCta, GdFaq, GdPageHero } from "@/components/site/gd/blocks";
import { AutoTranslate } from "@/components/site/auto-translate";
import { db, schema } from "@/db";
import { RailCallback } from "@/components/site/gd/rail-callback";
import { Icon } from "@/components/site/icons";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { customerTourById } from "@/lib/customer-tours";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { contactLinks, href, marketFor, YEARS_EXPERIENCE } from "@/lib/market";
import { asLocale, pageMeta, tourJsonLd } from "@/lib/seo";
import { categoryLabels, contactPrice, toCardData } from "@/lib/tour-catalog";
import { tourDetails } from "@/lib/tour-details";
import { joinLabel } from "@/lib/tour-categories";
import { programText } from "@/lib/tour-program";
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

export default function Page({ params, searchParams }: PageProps<"/[lang]/tours/[id]">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <TourPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function TourPage({ params, searchParams }: Pick<PageProps<"/[lang]/tours/[id]">, "params" | "searchParams">) {
  const { lang, id } = await params;
  const { format: rawFormat } = await searchParams;
  if (!isLocale(lang)) notFound();
  await connection();
  const catalog = await getCatalog();
  const row = catalog.services.find((s) => s.id === id);
  if (!row) notFound();

  const locale: Locale = lang;
  const t = translator(locale);
  const s = viewService(locale, row);
  const card = toCardData(locale, s);
  const detail = tourDetails[id];
  const customer = customerTourById.get(id);
  const days = viewDays(locale, catalog.allItinerary.filter((day) => day.serviceId === id));
  // the owner's printed programme (hour by hour, included, not included, children) wins over the generic copy
  const program = row.program;
  const plan = programText(program, locale);
  const planSource = plan === program?.ko ? "ko" : plan === program?.vi ? "vi" : "en";
  // a flyer or album photo is shown only once it is in the media library (flyers are set ahead of their upload)
  const flyers = locale === "vi" ? [program?.flyers?.vi, program?.flyers?.en] : [program?.flyers?.en, program?.flyers?.vi];
  const present = await mediaPresent([...flyers, ...(program?.photos ?? [])]);
  const flyer = flyers.find((p) => p && present(p)) ?? null;
  const photos = (program?.photos ?? []).filter(present);
  const minGuests = program?.minGuests ?? null;
  const multiDay = card.category === "multi";
  // Two separate places (owner, 2026-12-21): a tour page is the private car + guide programme; opened from the
  // "Tour ghép" page (/join-tours, ?format=join) the same tour is shown and requested as a join-in daily tour — no picker.
  const join = rawFormat === "join" && row.joinTour && s.type === "tour";
  // a photo appears once per page: the cover and the album first, then itinerary photos, similar tours and the
  // closing banner each skip one already shown (guests noticed the same pictures over and over)
  const shown = new Set<string>([s.image, ...photos, ...(flyer ? [flyer] : [])]);
  const showOnce = (image: string | undefined) => (image && !shown.has(image) ? (shown.add(image), image) : undefined);
  const stops = (plan
    ? plan.schedule.map((step) => ({ name: step.time, text: step.text, image: undefined as string | undefined, nameSource: null, textSource: null }))
    : days.length
    ? days.map((day) => ({ name: day.title, text: day.details, image: day.image as string | undefined, nameSource: day.titleSource, textSource: day.detailsSource }))
    : customer
      ? []
      : (detail?.stops ?? []).map((stop) => ({ name: l3(locale, stop.name), text: l3(locale, stop.text), image: undefined as string | undefined, nameSource: null, textSource: null }))
  ).map((stop) => ({ ...stop, image: showOnce(stop.image) }));
  const matchesCustomerCopy = customer != null && s.name === l3(locale, customer.name) && s.description === l3(locale, customer.description);
  // the long overview copy describes the private car, so a join-in tour shows its short description instead
  const overview = detail && !join && (!customer || matchesCustomerCopy) ? l3(locale, detail.overview) : s.description;
  const includesNote = matchesCustomerCopy && customer.includesNote ? l3(locale, customer.includesNote) : null;
  const whyChoose = matchesCustomerCopy && !plan ? customer.whyChoose : [];
  const storyQuote = matchesCustomerCopy ? customer.quote : null;
  // similar tours: same category first, starting after this tour in the list so each tour suggests different ones
  const sameType = viewServices(locale, catalog.services).filter((o) => o.type === s.type && (!join || o.joinTour));
  const at = sameType.findIndex((o) => o.id === id);
  const others = [...sameType.slice(at + 1), ...sameType.slice(0, Math.max(at, 0))].map((o) => toCardData(locale, o));
  const related: typeof others = [];
  for (const o of [...others.filter((o) => o.category === card.category), ...others.filter((o) => o.category !== card.category)]) {
    if (related.length === 4) break;
    if (showOnce(o.image)) related.push(o);
  }
  const ctaImage = ctaPhotos.find((p) => !shown.has(p));
  const links = contactLinks(catalog.settings);
  const consult = `${href(locale, "consult")}?tour=${encodeURIComponent(id)}${join ? "&format=join" : ""}`;
  const chat = marketFor(locale).channels.find((c) => c !== "phone") ?? "whatsapp";
  const message = `${s.name} (${s.duration})${join ? ` · ${joinLabel[locale]}` : ""}\n${t(
    "Hello Mr. Lam, I would like an itinerary and quotation for this tour.",
    "Chào anh Lâm, tôi muốn nhận lịch trình và báo giá cho hành trình này.",
    "안녕하세요 람 기사님, 이 투어 일정과 견적을 문의드립니다.",
  )}`;
  const chatHref = chat === "whatsapp" ? `${links.whatsapp}?text=${encodeURIComponent(message)}` : links.zalo;

  const facts: [string, string][] = [
    [t("Duration", "Thời lượng", "소요 시간"), s.duration],
    [t("Format", "Hình thức", "형태"), join ? joinLabel[locale] : t("100% private", "100% đi riêng", "100% 단독")],
    [
      t("Vehicle", "Phương tiện", "차량"),
      join ? t("Shared tour bus", "Xe du lịch ghép khách", "조인 투어 차량") : t("4 · 7 · 16 seats", "Xe 4 · 7 · 16 chỗ", "4 · 7 · 16인승"),
    ],
    [
      t("Departure", "Khởi hành", "출발"),
      minGuests
        ? t(`Daily · from ${minGuests} guest${minGuests > 1 ? "s" : ""}`, `Hằng ngày · từ ${minGuests} khách`, `매일 · ${minGuests}인부터`)
        : t("Any day, hotel pickup", "Hằng ngày, đón tại khách sạn", "매일, 호텔 픽업"),
    ],
  ];
  const rail: [string, string][] = [
    [t("Category", "Loại hình", "유형"), categoryLabels[card.category][locale]],
    [t("Duration", "Thời lượng", "소요 시간"), s.duration],
    ...(s.type === "tour" && !join ? [[t("Driver-guide", "Tài xế kiêm HDV", "드라이버 가이드"), t(`English · ${YEARS_EXPERIENCE}+ yrs`, `Tiếng Anh · ${YEARS_EXPERIENCE}+ năm`, `영어 · ${YEARS_EXPERIENCE}년+`)] as [string, string]] : []),
    [t("Shopping", "Mua sắm", "쇼핑"), t("No forced stops", "Không ép mua sắm", "강요 없음")],
    // private-car terms; a join-in tour's terms are given when staff confirm the seats
    ...(join ? [] : [[t("Payment", "Thanh toán", "결제"), t("No deposit · last day", "Không cọc · ngày cuối", "선금 없음 · 마지막 날")] as [string, string]]),
  ];
  const anchors: [string, string][] = [
    ["#tong-quan", t("Overview", "Tổng quan", "소개")],
    ...(stops.length > 0 ? [["#lich-trinh", t("Itinerary", "Xem lịch trình", "일정")] as [string, string]] : []),
    ...(whyChoose.length > 0 || (plan && plan.included.length > 0) ? [["#dich-vu", t("What's included", "Dịch vụ chi tiết", "포함 사항")] as [string, string]] : []),
    ...(flyer || photos.length ? [["#hinh-anh", t("Photos", "Hình ảnh", "사진")] as [string, string]] : []),
    ...(related.length > 0 ? [["#goi-y", t("Similar tours", "Tour cùng mục", "비슷한 투어")] as [string, string]] : []),
  ];

  return (
    <div className="gd-page">
      <GdPageHero
        locale={locale}
        image={s.image}
        crumbs={[
          { label: t("Home", "Trang chủ", "홈"), href: href(locale, "home") },
          ...(join
            ? [{ label: joinLabel[locale], href: href(locale, "joinTours") }]
            : [
                { label: t("Tours", "Tour", "투어"), href: href(locale, "tours") },
                { label: categoryLabels[card.category][locale], href: `${href(locale, "tours")}?cat=${card.category}` },
              ]),
          { label: s.name },
        ]}
        tags={
          <>
            {s.featured && <span className="gd-tag is-gold">{s.badge ?? t("Best seller", "Nổi bật", "추천")}</span>}
            {join ? <span className="gd-tag is-gold">{joinLabel[locale]}</span> : <span className="gd-tag">{t("Private tour", "Tour riêng", "프라이빗 투어")}</span>}
            <span className="gd-tag is-light">{s.duration}</span>
          </>
        }
        title={<AutoTranslate source={s.nameSource || "en"} target={locale}><span data-auto-translate={s.autoName || undefined}>{s.name}</span></AutoTranslate>}
        lead={<AutoTranslate source={s.descriptionSource || "en"} target={locale}><span data-auto-translate={s.autoDescription || undefined}>{s.description}</span></AutoTranslate>}
      >
        <div className="gd-pills">
          {anchors.map(([to, label]) => (
            <a key={to} href={to}>
              {label}
            </a>
          ))}
        </div>
      </GdPageHero>

      <section className="gd-sec is-tight">
        <div className="gd-wrap gd-detail">
          <div>
            <div className="gd-facts">
              {facts.map(([k, v]) => (
                <div key={k} className="gd-fact">
                  <small>{k}</small>
                  <b>{v}</b>
                </div>
              ))}
            </div>

            <div className="gd-block" id="tong-quan">
              <h2>{t("Overview", "Tổng quan hành trình", "투어 소개")}</h2>
              <AutoTranslate source={s.descriptionSource || "en"} target={locale}><p data-auto-translate={overview === s.description && s.autoDescription || undefined}>{overview}</p></AutoTranslate>
              {includesNote && (
                <div className="gd-callout">
                  <Icon name="shield" />
                  <p>{includesNote}</p>
                </div>
              )}
              {card.placeNames.length > 0 && (
                <div className="gd-tagrow">
                  {card.placeNames.map((name) => (
                    <span key={name}>{name}</span>
                  ))}
                </div>
              )}
              {!join && detail && detail.bestFor.length > 0 && (
                <div className="gd-tagrow">
                  {detail.bestFor.map((b, i) => (
                    <span key={i}>
                      {t("Ideal for", "Phù hợp", "추천")}: {l3(locale, b)}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {plan ? (
              <AutoTranslate source={planSource} target={locale}>
              <div className="gd-block" id="lich-trinh">
                <h2>{t("Programme of the day", "Lịch trình trong ngày", "당일 일정")}</h2>
                {plan.tagline && <p className="gd-plan-tagline" data-auto-translate>{plan.tagline}</p>}
                <ol className="gd-timeline is-hours">
                  {plan.schedule.map((step, i) => (
                    <li key={i}>
                      <span className="gd-tl-time">{step.time || "•"}</span>
                      <p data-auto-translate>{step.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
              </AutoTranslate>
            ) : stops.length > 0 && (
              <div className="gd-block" id="lich-trinh">
                <h2>{multiDay ? t("Day by day", "Lịch trình từng ngày", "일자별 일정") : s.type === "tour" ? t("Your route", "Lộ trình trải nghiệm", "상세 코스") : t("How it works", "Cách thức", "이용 방법")}</h2>
                <AutoTranslate source="vi" target={locale}>
                <ol className="gd-timeline">
                  {stops.map((stop, i) => (
                    <li key={i}>
                      <span className="gd-tl-no">{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <b data-auto-translate={!!stop.nameSource || undefined} data-translate-source={stop.nameSource || undefined}>{stop.name}</b>
                        <p data-auto-translate={!!stop.textSource || undefined} data-translate-source={stop.textSource || undefined}>{stop.text}</p>
                      </div>
                      {stop.image ? (
                        <span className="gd-tl-img">
                          <Image src={imgPath(stop.image)} alt={stop.name} fill sizes="(max-width: 720px) 80vw, 130px" />
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ol>
                </AutoTranslate>
              </div>
            )}

            {whyChoose.length > 0 && (
              <div className="gd-block" id="dich-vu">
                <h2>{t("What's included", "Dịch vụ bao gồm", "포함 사항")}</h2>
                <div className="gd-includes">
                  {whyChoose.map((item, i) => (
                    <div key={i} className="gd-include">
                      <i aria-hidden="true">✓</i>
                      <div>
                        <b>{l3(locale, item.title)}</b>
                        <p>{l3(locale, item.body)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {plan && (plan.included.length > 0 || plan.activities.length > 0) && (
              <AutoTranslate source={planSource} target={locale}>
              <div className="gd-block" id="dich-vu">
                {plan.activities.length > 0 && (
                  <>
                    <h2>{t("Activities", "Các hoạt động", "체험 활동")}</h2>
                    <ul className="gd-checks">
                      {plan.activities.map((a, i) => (
                        <li key={i} data-auto-translate>{a}</li>
                      ))}
                    </ul>
                  </>
                )}
                {plan.included.length > 0 && (
                  <>
                    <h2>{t("What's included", "Dịch vụ bao gồm", "포함 사항")}</h2>
                    <ul className="gd-checks">
                      {plan.included.map((a, i) => (
                        <li key={i} data-auto-translate>{a}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              </AutoTranslate>
            )}

            {plan && (plan.notIncluded || plan.children.length > 0) && (
              <AutoTranslate source={planSource} target={locale}>
              <div className="gd-block">
                <h2>{t("Good to know", "Ghi chú", "참고 사항")}</h2>
                {plan.notIncluded && (
                  <p className="gd-plan-note">
                    <b>{t("Not included: ", "Không bao gồm: ", "불포함: ")}</b>
                    <span data-auto-translate>{plan.notIncluded.replace(/^(Không bao gồm|Not included)\s*:\s*/i, "")}</span>
                  </p>
                )}
                {plan.children.length > 0 && (
                  <div className="gd-plan-note">
                    <b>{t("Children", "Trẻ em", "어린이")}</b>
                    <ul>
                      {plan.children.map((c, i) => (
                        <li key={i} data-auto-translate>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              </AutoTranslate>
            )}

            {(flyer || photos.length > 0) && (
              <div className="gd-block" id="hinh-anh">
                <h2>{t("Photos & printable programme", "Hình ảnh & lịch trình dạng ảnh", "사진 · 일정표")}</h2>
                <div className="gd-plan-photos">
                  {flyer && (
                    <a className="gd-plan-flyer" href={imgPath(flyer)} target="_blank" rel="noopener" title={t("Open the programme to save or share", "Mở ảnh lịch trình để lưu hoặc gửi Zalo", "일정표 열기")}>
                      <Image src={imgPath(flyer)} alt={`${s.name} — ${t("programme", "lịch trình", "일정표")}`} fill sizes="(max-width: 720px) 60vw, 260px" />
                      <span>{t("Programme · tap to enlarge", "Lịch trình · bấm để xem lớn", "일정표 · 눌러서 크게 보기")}</span>
                    </a>
                  )}
                  {photos.map((p, i) => (
                    <a key={p} className="gd-plan-photo" href={imgPath(p)} target="_blank" rel="noopener">
                      <Image src={imgPath(p)} alt={`${s.name} ${i + 1}`} fill sizes="(max-width: 720px) 45vw, 260px" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {storyQuote && (
              <div className="gd-block">
                <p className="gd-quote">{l3(locale, storyQuote.heading)}</p>
                <p>{l3(locale, storyQuote.body)}</p>
              </div>
            )}

            <div className="gd-callout">
              <Icon name="chat" />
              <p>
                {t(
                  "Times and stops are flexible — tell us what you love and we adjust. Your quote states clearly what is included before you confirm.",
                  "Giờ giấc và điểm dừng đều linh hoạt — cho chúng tôi biết quý khách thích gì để điều chỉnh. Báo giá ghi rõ những gì đã bao gồm trước khi xác nhận.",
                  "시간과 코스는 자유롭게 바꿀 수 있어요. 확정 전에 포함 사항을 견적서에 분명히 적어 드립니다.",
                )}
              </p>
            </div>
          </div>

          <aside className="gd-rail" aria-label={t("Quick consult", "Tư vấn nhanh", "빠른 상담")}>
            <div className="gd-rail-card">
              <div className="gd-rail-head">
                <small>{t("Quick consult", "Tư vấn nhanh", "빠른 상담")}</small>
                <b>{contactPrice[locale]}</b>
                <span>
                  {join
                    ? t("Priced per guest", "Tính theo số khách", "1인 기준 견적")
                    : t("Priced for your group and car", "Tính theo số khách & loại xe", "인원과 차량에 맞춰 견적")}
                </span>
              </div>
              {join && (
                <p className="gd-rail-format">
                  <Icon name="calendar" />
                  <b>{joinLabel[locale]}</b>
                  <span>{t("Daily, from 1 guest", "Hằng ngày, từ 1 khách", "매일, 1인부터")}</span>
                </p>
              )}
              <dl>
                {rail.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <RailCallback locale={locale} tour={s.name} format={join ? "join" : undefined} zalo={links.zalo} whatsapp={links.whatsapp} />
            </div>
            {!join && (
              <div className="gd-rail-note">
                <b>{t("No deposit.", "Không cần đặt cọc.", "선금 없음.")}</b>{" "}
                {t("You pay on the last day of your trip.", "Quý khách thanh toán vào ngày cuối hành trình.", "여행 마지막 날 결제하세요.")}
              </div>
            )}
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="gd-sec is-tight is-paper" id="goi-y">
          <div className="gd-wrap">
            <div className="gd-head">
              <div>
                <p className="gd-kicker">{t("You may also like", "Tour cùng mục", "함께 보면 좋은 투어")}</p>
                <h2 className="gd-title">{t("More private trips", "Thêm hành trình riêng", "다른 프라이빗 투어")}</h2>
              </div>
              <Link className="gd-link" href={href(locale, "tours")}>
                {t("All tours", "Tất cả tour", "전체 투어")} <Icon name="arrow" />
              </Link>
            </div>
            <AutoTranslate source="en" target={locale}>
            <div className="gd-related">
              {related.map((o) => (
                <Link key={o.id} className="gd-mini" href={href(locale, "tours", `/${o.id}${join ? "?format=join" : ""}`)}>
                  <div className="gd-mini-img">
                    <Image src={imgPath(o.image)} alt="" fill sizes="(max-width: 720px) 92vw, 300px" />
                  </div>
                  <div>
                    <small data-auto-translate={o.autoDuration || undefined} data-translate-source={o.durationSource || undefined}>{o.duration}</small>
                    <b data-auto-translate={o.autoName || undefined} data-translate-source={o.nameSource || undefined}>{o.name}</b>
                    <span>{contactPrice[locale]}</span>
                  </div>
                </Link>
              ))}
            </div>
            </AutoTranslate>
          </div>
        </section>
      )}

      <section className="gd-sec">
        <div className="gd-wrap" style={{ maxWidth: 900 }}>
          <div className="gd-head">
            <div>
              <p className="gd-kicker">{t("Good to know", "Câu hỏi thường gặp", "자주 묻는 질문")}</p>
              <h2 className="gd-title">{t("Before you book", "Trước khi đặt tour", "예약 전 확인하세요")}</h2>
            </div>
          </div>
          <GdFaq locale={locale} />
        </div>
      </section>

      <GdCta locale={locale} settings={catalog.settings} image={ctaImage} />

      <div className="gd-mobile-bar">
        <Link className="gd-btn" href={consult}>
          {t("Get a quote", "Nhận báo giá", "견적 받기")}
        </Link>
        <a className="gd-btn is-navy" href={chatHref} target="_blank" rel="noopener">
          {chat === "zalo" ? "Zalo" : "WhatsApp"}
        </a>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(tourJsonLd(locale, { ...s, price: null }, stops, catalog.settings)) }} />
      <SiteEffects />
    </div>
  );
}

/** Backdrops for the closing banner: the first one not already on the page. */
const ctaPhotos = ["places/hoi-an-river.jpg", "places/hai-van-pass.jpg", "places/da-nang-2.jpg", "places/road-trip-2.jpg", "places/son-tra-2.jpg"];

/** Which of these image paths are usable: a path outside the media library always is, a /media/{id}/… one once that photo exists. */
async function mediaPresent(paths: (string | null | undefined)[]) {
  const idOf = (p: string) => p.match(/^\/media\/([0-9a-f]{16})\//)?.[1];
  const ids = [...new Set(paths.flatMap((p) => (p && idOf(p) ? [idOf(p)!] : [])))];
  const found = new Set(ids.length ? (await db.select({ id: schema.media.id }).from(schema.media).where(inArray(schema.media.id, ids))).map((r) => r.id) : []);
  return (p: string) => {
    const id = idOf(p);
    return !id || found.has(id);
  };
}
