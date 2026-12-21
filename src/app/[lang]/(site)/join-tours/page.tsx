import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AutoTranslate } from "@/components/site/auto-translate";
import { GdCta, GdFaq, GdHead, GdPageHero } from "@/components/site/gd/blocks";
import { TourFormats } from "@/components/site/gd/tour-formats";
import { Icon } from "@/components/site/icons";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { mediaPresent } from "@/lib/media-present";
import { imgPath } from "@/lib/media-url";
import { asLocale, pageMeta } from "@/lib/seo";
import { joinLabel, toCardData, uniqueTourCardImages } from "@/lib/tour-catalog";
import { viewServices } from "@/lib/views";

/**
 * /join-tours — the join-in daily tours ("tour ghép") on their own page (owner, 2026-12-21): what a join-in tour is next to
 * the private car + guide and the group tour, how to book one, then every tour flagged "Có tour ghép" in the admin.
 * The owner wants the tours shown as their printed flyers (the Drive "LỊCH TRÌNH DAILY TOUR" images), not as tour cards:
 * each flyer opens the tour page in join mode (?format=join). A tour without an uploaded flyer shows its cover photo.
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/join-tours">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/join-tours",
    t("Join-in daily tours from Da Nang — Ba Na, Hoi An, Hue", "Tour ghép hằng ngày từ Đà Nẵng — Bà Nà, Hội An, Huế", "다낭 출발 매일 조인 투어 — 바나힐, 호이안, 후에"),
    t(
      "Join a shared day tour with a guide, departing daily from just 1 guest: Ba Na Hills, Hoi An, Hue, My Son and more. Prefer your own car? Every tour also runs private.",
      "Tour ghép có hướng dẫn viên, khởi hành hằng ngày chỉ từ 1 khách: Bà Nà, Hội An, Huế, Mỹ Sơn… Muốn đi riêng? Tour nào cũng có xe riêng + HDV.",
      "가이드와 함께하는 조인 투어, 1인부터 매일 출발: 바나힐, 호이안, 후에, 미선 등. 전용 차량으로도 모든 투어가 가능해요.",
    ),
    "places/ba-na-hills.jpg",
  );
}

export default function Page({ params }: PageProps<"/[lang]/join-tours">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <JoinToursPage params={params} />
    </Suspense>
  );
}

async function JoinToursPage({ params }: Pick<PageProps<"/[lang]/join-tours">, "params">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const locale: Locale = lang;
  const t = translator(locale);
  const catalog = await getCatalog();
  const all = uniqueTourCardImages(viewServices(locale, catalog.services).map((s) => toCardData(locale, s)), catalog.allItinerary);
  const tours = all.filter((tour) => tour.joinTour);
  // the flyer in the page language (Vietnamese → pink VI flyer, everyone else → English), once its photo is uploaded
  const programs = new Map(catalog.services.map((row) => [row.id, row.program]));
  const candidates = (id: string) => {
    const f = programs.get(id)?.flyers;
    return (locale === "vi" ? [f?.vi, f?.en] : [f?.en, f?.vi]).filter((p): p is string => !!p);
  };
  const present = await mediaPresent(tours.flatMap((tour) => candidates(tour.id)));
  const flyers = tours.map((tour) => {
    const flyer = candidates(tour.id).find(present);
    return { tour, image: flyer ?? tour.image, flyer: !!flyer };
  });
  const consult = href(locale, "consult");

  const steps: [string, string][] = [
    [t("Pick a tour", "Chọn tour", "투어 선택"), t("Choose a programme below and open it to read the day hour by hour.", "Chọn một chương trình bên dưới, xem lịch trình từng giờ.", "아래에서 투어를 골라 시간별 일정을 확인하세요.")],
    [
      t("Send your date", "Gửi ngày đi", "날짜 보내기"),
      t("Leave your phone, Zalo or WhatsApp with the date and number of guests.", "Để lại số điện thoại / Zalo / WhatsApp kèm ngày đi và số khách.", "전화번호나 WhatsApp으로 날짜와 인원을 알려 주세요."),
    ],
    [
      t("We confirm", "Xác nhận chỗ", "예약 확정"),
      t("We confirm your seats, the price and the pick-up time and place.", "Chúng tôi xác nhận chỗ, giá và giờ, điểm đón cho quý khách.", "좌석, 요금, 픽업 시간과 장소를 확정해 드려요."),
    ],
    [
      t("Enjoy the day", "Lên đường", "출발"),
      t("The tour bus and guide pick you up at your hotel or the meeting point.", "Xe và hướng dẫn viên đón quý khách tại khách sạn hoặc điểm hẹn.", "투어 차량과 가이드가 호텔이나 미팅 장소로 모시러 가요."),
    ],
  ];

  return (
    <div className="gd-page">
      <GdPageHero
        locale={locale}
        image="places/ba-na-hills.jpg"
        kicker={t("Daily tour · departs every day", "Daily tour · khởi hành hằng ngày", "데일리 투어 · 매일 출발")}
        crumbs={[
          { label: t("Home", "Trang chủ", "홈"), href: href(locale, "home") },
          { label: t("Tours", "Tour", "투어"), href: href(locale, "tours") },
          { label: joinLabel[locale] },
        ]}
        title={t("Join-in daily tours", "Tour ghép hằng ngày", "매일 출발 조인 투어")}
        lead={t(
          "Travelling solo or as a couple? Join other guests on a tour bus with a guide — fixed programme, departures every day from just 1 guest. Prefer your own car and pace? Every tour here also runs private, or for your whole group.",
          "Đi một mình hay đi hai người? Ghép cùng các khách lẻ khác trên xe du lịch có hướng dẫn viên — lịch trình cố định, khởi hành hằng ngày chỉ từ 1 khách. Muốn đi riêng theo nhịp của mình? Tour nào ở đây cũng đi được bằng xe riêng + HDV, hoặc tour đoàn cho cả nhóm.",
          "혼자 또는 둘이 여행하시나요? 다른 여행자들과 함께 투어 차량과 가이드로 떠나요 — 정해진 일정, 1인부터 매일 출발. 전용 차량이나 단체 투어로도 모두 가능해요.",
        )}
      >
        <div className="gd-pills">
          <a href="#danh-sach">{t(`See the ${tours.length} tours`, `Xem ${tours.length} tour ghép`, `투어 ${tours.length}개 보기`)}</a>
          <a href="#hinh-thuc">{t("Join-in or group", "Tour ghép · Tour đoàn", "조인 · 단체")}</a>
          <Link href={consult}>{t("Ask us", "Nhận tư vấn", "상담 받기")}</Link>
        </div>
      </GdPageHero>

      <section className="gd-sec is-tight" id="hinh-thuc">
        <div className="gd-wrap">
          <GdHead
            kicker={t("Besides the private car", "Ngoài xe riêng + HDV", "전용 차량 외에")}
            title={
              <>
                {t("Join-in", "Tour ghép", "조인 투어")} <em>{t("or group tour", "hoặc tour đoàn", "또는 단체 투어")}</em>
              </>
            }
            lead={
              <>
                {t(
                  "Our main programme is a private car with your own driver-guide. Besides it, join the daily shared tour — or book a tour for your whole group.",
                  "Chương trình chính của chúng tôi là xe riêng kèm tài xế kiêm hướng dẫn viên. Ngoài ra quý khách có thể đi tour ghép hằng ngày, hoặc đặt tour đoàn cho cả nhóm.",
                  "기본 프로그램은 전용 차량과 전담 드라이버 가이드예요. 그 밖에 매일 출발하는 조인 투어, 또는 단체 전용 투어를 예약할 수 있어요.",
                )}{" "}
                <Link className="gd-link" href={href(locale, "tours")}>
                  {t("See private tours", "Xem tour xe riêng", "프라이빗 투어 보기")}
                </Link>
              </>
            }
          />
          <TourFormats
            locale={locale}
            offered={["join", "group"]}
            actions={{
              join: { href: "#danh-sach", label: t("Choose a tour", "Chọn tour ghép", "투어 고르기") },
              group: { href: `${consult}?format=group`, label: t("Book a group tour", "Đặt tour đoàn", "단체 투어 문의") },
            }}
          />
        </div>
      </section>

      <section className="gd-sec is-tight is-paper">
        <div className="gd-wrap">
          <GdHead kicker={t("Booking", "Đặt tour", "예약")} title={t("How to join a tour", "Đặt tour ghép thế nào?", "조인 투어 예약 방법")} />
          <ol className="gd-join-steps">
            {steps.map(([title, body], i) => (
              <li key={title}>
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <b>{title}</b>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="gd-sec" id="danh-sach">
        <div className="gd-wrap">
          <GdHead
            kicker={joinLabel[locale]}
            title={
              <>
                {t("Tours you can", "Các tour", "매일")} <em>{t("join daily", "có ghép khách", "조인 가능한 투어")}</em>
              </>
            }
            aside={
              <Link className="gd-link" href={href(locale, "tours")}>
                {t("All tours", "Tất cả tour", "전체 투어")} <Icon name="arrow" />
              </Link>
            }
          />
          {flyers.length > 0 ? (
            <AutoTranslate source="en" target={locale}>
              <ul className="gd-flyers">
                {flyers.map(({ tour, image, flyer }, i) => {
                  const page = href(locale, "tours", `/${tour.id}?format=join`);
                  return (
                    <li key={tour.id} className={flyer ? "" : "is-cover"}>
                      <Link className="gd-flyer-img" href={page}>
                        <Image src={imgPath(image)} alt={`${tour.name} — ${t("programme", "lịch trình", "일정표")}`} fill priority={i < 4} sizes="(max-width: 520px) 92vw, (max-width: 1020px) 46vw, 300px" />
                        {!flyer && <b data-auto-translate={tour.autoName || undefined} data-translate-source={tour.nameSource || undefined}>{tour.name}</b>}
                      </Link>
                      <div className="gd-flyer-foot">
                        <Link href={page} data-auto-translate={tour.autoName || undefined} data-translate-source={tour.nameSource || undefined}>
                          {tour.name}
                        </Link>
                        <span>
                          {flyer && (
                            <a href={imgPath(image)} target="_blank" rel="noopener" title={t("Open the programme to save or share", "Mở ảnh lịch trình để lưu hoặc gửi Zalo", "일정표 열기")}>
                              {t("Full size", "Xem ảnh lớn", "크게 보기")}
                            </a>
                          )}
                          <Link className="gd-btn" href={page}>
                            {t("Book", "Đặt tour", "예약")} <Icon name="arrow" />
                          </Link>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </AutoTranslate>
          ) : (
            <div className="gd-empty">
              <p>{t("The daily tours are being updated — message us for today's departures.", "Lịch tour ghép đang được cập nhật — quý khách nhắn cho chúng tôi để biết chuyến hôm nay.", "조인 투어 일정을 업데이트 중이에요. 오늘 출발 편은 메시지로 문의해 주세요.")}</p>
              <Link className="gd-btn" href={consult}>
                {t("Ask us", "Nhận tư vấn", "상담 받기")}
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="gd-sec is-paper">
        <div className="gd-wrap" style={{ maxWidth: 900 }}>
          <GdHead kicker={t("Good to know", "Câu hỏi thường gặp", "자주 묻는 질문")} title={t("Before you book", "Trước khi đặt tour", "예약 전 확인하세요")} />
          <GdFaq locale={locale} />
        </div>
      </section>

      <GdCta locale={locale} settings={catalog.settings} image="places/hoi-an-river.jpg" />
      <SiteEffects />
    </div>
  );
}
