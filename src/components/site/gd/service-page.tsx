import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import type { Catalog } from "@/lib/catalog";
import { getDestination } from "@/lib/destinations";
import { translator, type Locale } from "@/lib/i18n";
import { contactLinks, href, marketFor, YEARS_EXPERIENCE } from "@/lib/market";
import { FLEET, SERVICE_SLUGS, servicePages, TICKET_STUBS, type ServicePage } from "@/lib/service-pages";
import type { TourCardData } from "@/lib/tour-catalog";
import { Icon } from "../icons";
import { GdCta } from "./blocks";
import { GdTourCard } from "./tour-card";

/**
 * A service page: sky hero with a floating photo collage, four promises, a signature section that is different for
 * every service, the steps drawn as a road, who it suits, matching tours and the other services.
 */
export function ServicePageView({
  locale,
  page,
  settings,
  related,
}: {
  locale: Locale;
  page: ServicePage;
  settings: Catalog["settings"];
  related: TourCardData[];
}) {
  const t = translator(locale);
  const L = (v: { en: string; vi: string; ko: string }) => v[locale];
  const consult = `${href(locale, "consult")}${page.consultTour ? `?tour=${page.consultTour}` : ""}`;
  const links = contactLinks(settings);
  const chat = marketFor(locale).channels.find((c) => c !== "phone") ?? "whatsapp";
  const message = `${L(page.name)} — ${t(
    "Hello Mr. Lam, I would like a quote for this service.",
    "Chào anh Lâm, tôi muốn nhận báo giá cho dịch vụ này.",
    "안녕하세요 람 기사님, 이 서비스 견적을 문의드립니다.",
  )}`;
  const chatHref = chat === "whatsapp" ? `${links.whatsapp}?text=${encodeURIComponent(message)}` : links.zalo;
  const others = SERVICE_SLUGS.filter((s) => s !== page.slug).map((s) => servicePages[s]);

  return (
    <div className="gd-page sv-page">
      {/* ---------- hero ---------- */}
      <section className={`sv-hero is-${page.slug}`}>
        <div className="sv-hero-sky" aria-hidden="true">
          <i className="gd-cloud is-a" />
          <i className="gd-cloud is-b" />
          <span className="sv-hero-mark">
            <Icon name={page.icon} />
          </span>
        </div>
        <div className="gd-wrap sv-hero-grid">
          <div className="sv-hero-copy">
            <nav className="gd-crumbs" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
              <span>
                <Link href={href(locale, "home")}>{t("Home", "Trang chủ", "홈")}</Link>
              </span>
              <span>
                <Link href={href(locale, "services")}>{t("Services", "Dịch vụ", "서비스")}</Link>
              </span>
              <span>
                <span aria-current="page">{L(page.name)}</span>
              </span>
            </nav>
            <p className="gd-thero-script">{L(page.script)}</p>
            <h1>
              {L(page.title)} <em>{L(page.em)}</em>
            </h1>
            <p className="sv-kicker">
              <Icon name={page.icon} /> {L(page.kicker)}
            </p>
            <p className="gd-thero-lead">{L(page.lead)}</p>
            <div className="sv-hero-actions">
              <Link className="gd-btn" href={consult}>
                {t("Get my quote", "Nhận báo giá", "견적 받기")} <Icon name="arrow" />
              </Link>
              <a className="sv-btn-ghost" href={chatHref} target="_blank" rel="noopener">
                {chat === "zalo" ? t("Message on Zalo", "Nhắn Zalo", "Zalo 문의") : t("Message on WhatsApp", "Nhắn WhatsApp", "WhatsApp 문의")}
              </a>
            </div>
          </div>
          <div className="sv-collage" aria-hidden="true">
            {page.photos.map((src, i) => (
              <figure key={src} className={`sv-polaroid is-${i}`}>
                <Image src={imgPath(src)} alt="" fill sizes={i === 0 ? "(max-width: 1020px) 70vw, 380px" : "(max-width: 1020px) 40vw, 220px"} priority={i === 0} />
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- promises ---------- */}
      <section className="gd-sec is-tight">
        <div className="gd-wrap">
          <ol className="sv-promises">
            {page.highlights.map((h, i) => (
              <li key={i}>
                <span className="sv-promise-ico">
                  <Icon name={h.icon} />
                </span>
                <small>0{i + 1}</small>
                <h2>{L(h.title)}</h2>
                <p>{L(h.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- signature ---------- */}
      {page.slug === "private-car" && <Fleet locale={locale} />}
      {page.slug === "airport-transfer" && <BoardingPass locale={locale} />}
      {page.slug === "driver-guide" && <TwoRoles locale={locale} />}
      {page.slug === "tickets-hotels" && <Tickets locale={locale} />}

      {/* ---------- how it works: a road with four milestones ---------- */}
      <section className="gd-sec is-paper">
        <div className="gd-wrap">
          <div className="sv-head">
            <p className="gd-kicker">{t("How it works", "Cách thức", "진행 방법")}</p>
            <h2 className="gd-title">
              {t("Four easy", "Bốn bước", "네 단계면")} <em>{t("steps", "thật nhẹ nhàng", "충분해요")}</em>
            </h2>
          </div>
          <ol className="sv-road">
            {page.steps.map((s, i) => (
              <li key={i}>
                <span className="sv-road-dot">{i + 1}</span>
                <h3>{L(s.name)}</h3>
                <p>{L(s.text)}</p>
              </li>
            ))}
          </ol>
          {page.bestFor.length > 0 && (
            <div className="sv-bestfor">
              <span>{t("Perfect for", "Phù hợp cho", "이런 분께 추천")}</span>
              {page.bestFor.map((b) => (
                <b key={b.en}>{L(b)}</b>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------- matching tours ---------- */}
      {related.length > 0 && (
        <section className="gd-sec">
          <div className="gd-wrap">
            <div className="sv-head is-row">
              <div>
                <p className="gd-kicker">{t("Book it with", "Kết hợp cùng", "함께 예약하기")}</p>
                <h2 className="gd-title">
                  {t("Journeys that", "Hành trình", "이 서비스와")} <em>{t("include it", "phù hợp", "어울리는 여정")}</em>
                </h2>
              </div>
              <Link className="gd-link" href={href(locale, "tours")}>
                {t("All tours", "Tất cả tour", "전체 투어")} <Icon name="arrow" />
              </Link>
            </div>
            <div className="gd-cards">
              {related.slice(0, 3).map((tour) => (
                <GdTourCard key={tour.id} locale={locale} tour={tour} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- other services ---------- */}
      <section className="gd-sec is-tight is-paper">
        <div className="gd-wrap">
          <p className="gd-kicker">{t("More services", "Dịch vụ khác", "다른 서비스")}</p>
          <div className="sv-others">
            {others.map((o) => (
              <Link key={o.slug} className="sv-other" href={href(locale, "services", `/${o.slug}`)}>
                <span className="sv-promise-ico">
                  <Icon name={o.icon} />
                </span>
                <span>
                  <b>{L(o.name)}</b>
                  <small>{L(o.short)}</small>
                </span>
                <Icon name="arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <GdCta locale={locale} settings={settings} image={page.photos[1]} />
    </div>
  );
}

/* ---------- private car: three cars drawn as seat maps, and a road strip of distances from Da Nang ---------- */
function Fleet({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const stops = ["marble-mountains", "son-tra", "hoi-an", "hai-van-pass", "ba-na-hills", "my-son", "hue"]
    .map((s) => getDestination(s))
    .filter((d) => d != null)
    .sort((a, b) => a.distance.km - b.distance.km);
  return (
    <section className="gd-sec is-navy sv-sig">
      <div className="gd-wrap">
        <div className="sv-head">
          <p className="gd-kicker is-light">{t("Choose your car", "Chọn chiếc xe của bạn", "차량 선택")}</p>
          <h2 className="gd-title">
            {t("One car,", "Một chiếc xe,", "한 대의 차,")} <em>{t("just for you", "chỉ dành cho bạn", "오직 당신만을 위해")}</em>
          </h2>
        </div>
        <div className="sv-fleet">
          {FLEET.map((car) => (
            <article key={car.seats} className="sv-car">
              <div className={`sv-seats is-${car.seats}`} aria-hidden="true">
                <i className="is-driver" />
                {Array.from({ length: car.seats - 1 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
              <h3>
                <b>{car.seats}</b> {t("seats", "chỗ", "인승")}
              </h3>
              <p className="sv-car-kind">{car.kind[locale]}</p>
              <p>
                {t(`Up to ${car.seats - 1} guests`, `Tối đa ${car.seats - 1} khách`, `최대 ${car.seats - 1}명`)} · {car.fits[locale]}
              </p>
            </article>
          ))}
        </div>
        <p className="sv-note">{t("The driver takes one seat, so each car carries one guest fewer than its seats.", "Tài xế ngồi một ghế, nên mỗi xe chở ít hơn số chỗ một khách.", "기사님이 한 자리를 쓰므로 탑승 인원은 좌석 수보다 1명 적어요.")}</p>

        <div className="sv-roadstrip">
          <p className="sv-roadstrip-title">
            <Icon name="route" /> {t("A day out from Da Nang", "Một ngày rong ruổi từ Đà Nẵng", "다낭에서 떠나는 하루")}
          </p>
          <ol>
            {stops.map((d) => (
              <li key={d.slug}>
                <b>{d.name[locale]}</b>
                <span>
                  {d.distance.km} km · ~{d.distance.minutes >= 60 ? `${Math.floor(d.distance.minutes / 60)}h${d.distance.minutes % 60 ? String(d.distance.minutes % 60).padStart(2, "0") : ""}` : `${d.distance.minutes}'`}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------- airport: a boarding pass ---------- */
function BoardingPass({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const hoiAn = getDestination("hoi-an");
  return (
    <section className="gd-sec is-navy sv-sig">
      <div className="gd-wrap">
        <div className="sv-head">
          <p className="gd-kicker is-light">{t("Your pass", "Tấm vé của bạn", "당신의 탑승권")}</p>
          <h2 className="gd-title">
            {t("Landing is", "Hạ cánh là", "착륙하면")} <em>{t("the easy part", "phần dễ nhất", "가장 쉬운 부분")}</em>
          </h2>
        </div>
        <div className="sv-pass">
          <div className="sv-pass-main">
            <div className="sv-pass-top">
              <span>{t("PRIVATE TRANSFER", "XE RIÊNG ĐƯA ĐÓN", "전용 픽업")}</span>
              <Icon name="plane" />
            </div>
            <div className="sv-pass-route">
              <div>
                <b>DAD</b>
                <small>{t("Da Nang Airport", "Sân bay Đà Nẵng", "다낭 공항")}</small>
              </div>
              <svg viewBox="0 0 160 30" aria-hidden="true" focusable="false">
                <path d="M4 24 Q80 -10 156 24" />
              </svg>
              <div>
                <b>
                  <Icon name="hotel" />
                </b>
                <small>{t("Your hotel", "Khách sạn của bạn", "숙소")}</small>
              </div>
            </div>
            <dl>
              <div>
                <dt>{t("Time", "Giờ đón", "시간")}</dt>
                <dd>{t("Any flight", "Mọi giờ bay", "모든 항공편")}</dd>
              </div>
              <div>
                <dt>{t("Car", "Xe", "차량")}</dt>
                <dd>4 · 7 · 16</dd>
              </div>
              <div>
                <dt>{t("Deposit", "Đặt cọc", "선금")}</dt>
                <dd>0₫</dd>
              </div>
              <div>
                <dt>{t("Booking", "Đặt xe", "예약")}</dt>
                <dd>WhatsApp · Zalo</dd>
              </div>
            </dl>
          </div>
          <div className="sv-pass-stub">
            <small>{t("Also to", "Đi tiếp", "다른 목적지")}</small>
            <b>{hoiAn?.name[locale]}</b>
            <span>{hoiAn ? `${hoiAn.distance.km} km · ~${hoiAn.distance.minutes}'` : ""}</span>
            <i className="sv-barcode" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- driver-guide: one person, two roles ---------- */
function TwoRoles({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const wheel = [
    t("Drives you safely, door to door", "Lái xe an toàn, đón tận nơi", "안전 운전, 문 앞까지"),
    t(`Knows these roads for ${YEARS_EXPERIENCE}+ years`, `Thuộc đường hơn ${YEARS_EXPERIENCE} năm`, `${YEARS_EXPERIENCE}년+ 길을 아는 베테랑`),
    t("Your private car, never shared", "Xe riêng, không ghép khách", "단독 차량, 합승 없음"),
  ];
  const side = [
    t("Shares the stories behind each place", "Kể câu chuyện từng điểm đến", "장소마다 숨은 이야기"),
    t("Suggests authentic local food", "Gợi ý quán ăn bản địa", "현지 맛집 추천"),
    t("Helps with hotels and tickets", "Hỗ trợ khách sạn, vé tham quan", "호텔 · 티켓 지원"),
  ];
  return (
    <section className="gd-sec is-navy sv-sig">
      <div className="gd-wrap">
        <div className="sv-duo">
          <div className="sv-duo-col">
            <p className="sv-duo-label">
              <Icon name="car" /> {t("Behind the wheel", "Sau tay lái", "운전석에서")}
            </p>
            <ul>
              {wheel.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
          <figure className="sv-duo-portrait">
            <span className="sv-duo-ring" aria-hidden="true" />
            <Image src="/images/gallery/g041.webp" alt={t("Our guests in Hoi An", "Khách cùng chúng tôi ở Hội An", "호이안에서 함께한 고객")} width={320} height={320} sizes="260px" />
            <figcaption>
              “{t("Your journey. Your pace. Your experience.", "Hành trình của bạn. Nhịp điệu của bạn. Trải nghiệm của bạn.", "당신의 여정. 당신의 속도. 당신의 경험.")}”
              <b>{t("Our driver-guide team", "Đội ngũ tài xế kiêm HDV", "드라이버 가이드 팀")}</b>
            </figcaption>
          </figure>
          <div className="sv-duo-col is-right">
            <p className="sv-duo-label">
              <Icon name="compass" /> {t("By your side", "Bên cạnh bạn", "당신 곁에서")}
            </p>
            <ul>
              {side.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- tickets & hotels: a fan of ticket stubs and a hotel key card ---------- */
function Tickets({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return (
    <section className="gd-sec is-navy sv-sig">
      <div className="gd-wrap">
        <div className="sv-head">
          <p className="gd-kicker is-light">{t("Ready when you are", "Sẵn sàng cho chuyến đi", "준비 완료")}</p>
          <h2 className="gd-title">
            {t("Tickets in hand,", "Vé trong tay,", "티켓은 손에,")} <em>{t("a room to come home to", "phòng chờ lúc về", "돌아갈 방은 준비된 채로")}</em>
          </h2>
        </div>
        <div className="sv-tickets">
          <ul className="sv-stubs">
            {TICKET_STUBS.map((s, i) => (
              <li key={s.image} className="sv-stub" style={{ ["--i" as string]: i }}>
                <span className="sv-stub-img">
                  <Image src={imgPath(s.image)} alt="" fill sizes="120px" />
                </span>
                <span className="sv-stub-text">
                  <small>{s.place[locale]}</small>
                  <b>{s.name[locale]}</b>
                </span>
                <span className="sv-stub-tear" aria-hidden="true">
                  <Icon name="ticket" />
                </span>
              </li>
            ))}
          </ul>
          <div className="sv-keycard">
            <span className="sv-keycard-chip" aria-hidden="true" />
            <small>{t("HOTEL BASE · DA NANG", "KHÁCH SẠN · ĐÀ NẴNG", "숙소 · 다낭")}</small>
            <b>{t("One hotel, many journeys", "Một khách sạn, nhiều hành trình", "호텔 한 곳, 여러 여정")}</b>
            <p>
              {t(
                "Stay at your preferred hotel in Da Nang and enjoy daily private excursions without changing rooms.",
                "Lưu trú cố định tại một khách sạn yêu thích ở Đà Nẵng, đi tham quan riêng mỗi ngày mà không cần đổi phòng.",
                "다낭의 선호 호텔 한 곳에 머물며 숙소를 옮기지 않고 매일 단독 여행을 즐기세요.",
              )}
            </p>
            <Icon name="hotel" />
          </div>
        </div>
        <p className="sv-note">
          {t(
            "Hotels, tickets and experiences are optional and quoted separately, according to your request.",
            "Khách sạn, vé và trải nghiệm là tùy chọn, được báo giá riêng theo nhu cầu.",
            "호텔, 티켓, 체험은 선택 사항이며 요청에 따라 별도로 견적을 안내해요.",
          )}
        </p>
      </div>
    </section>
  );
}
