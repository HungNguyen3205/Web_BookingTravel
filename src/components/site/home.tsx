import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { todayInVietnam } from "@/lib/booking";
import { getCatalog } from "@/lib/catalog";
import { getDestination } from "@/lib/destinations";
import { pick, translator, type Locale } from "@/lib/i18n";
import { contactLinks, href, YEARS_EXPERIENCE } from "@/lib/market";
import { agencyJsonLd } from "@/lib/seo";
import { categoryLabels, toCardData } from "@/lib/tour-catalog";
import { viewHero, viewServices } from "@/lib/views";
import { GdCta, GdHead } from "./gd/blocks";
import { ConsultWizard } from "./gd/consult-wizard";
import { GdTourCard } from "./gd/tour-card";
import { Icon, type IconName } from "./icons";
import { LightHero } from "./light-hero";
import { SiteEffects } from "./site-effects";

const PLACE_SLUGS = ["da-nang", "hoi-an", "ba-na-hills", "hue", "hai-van-pass", "son-tra"];
const MOSAIC: [string, { en: string; vi: string; ko: string }][] = [
  ["places/hoi-an-river.jpg", { en: "Hoi An by night", vi: "Hội An về đêm", ko: "호이안의 밤" }],
  ["places/ba-na-hills.jpg", { en: "Golden Bridge", vi: "Cầu Vàng", ko: "골든브릿지" }],
  ["places/hue-2.jpg", { en: "Imperial Hue", vi: "Cố đô Huế", ko: "후에 황궁" }],
  ["places/hai-van-pass-2.jpg", { en: "Hai Van Pass", vi: "Đèo Hải Vân", ko: "하이번 고개" }],
  ["places/marble-mountains.jpg", { en: "Marble Mountains", vi: "Ngũ Hành Sơn", ko: "오행산" }],
  ["places/da-nang-2.jpg", { en: "Da Nang coast", vi: "Biển Đà Nẵng", ko: "다낭 해변" }],
  ["places/my-son.jpg", { en: "My Son Sanctuary", vi: "Thánh địa Mỹ Sơn", ko: "미선 유적" }],
  ["places/son-tra-2.jpg", { en: "Son Tra Peninsula", vi: "Bán đảo Sơn Trà", ko: "선짜 반도" }],
];

/** Home — sky hero (prompt + 3 service cards), about, featured tours, destinations, services, why us, gallery, consult, CTA. */
export async function Home({ locale }: { locale: Locale }) {
  await connection(); // request-time: fresh "today" for the date picker, catalog from the memory cache
  const catalog = await getCatalog();
  const { settings, content } = catalog;
  const t = translator(locale);
  const services = viewServices(locale, catalog.services);
  const cards = services.map((s) => toCardData(locale, s));
  const featured = (cards.some((c) => c.featured) ? cards.filter((c) => c.featured) : cards).slice(0, 6);
  const { hero, description } = viewHero(locale, settings);
  const links = contactLinks(settings);
  const tours = href(locale, "tours");
  const consult = href(locale, "consult");
  const has = (id: string) => services.some((s) => s.id === id);

  const stats: [string, string, string][] = [
    [String(YEARS_EXPERIENCE), "+", t("Years of experience", "Năm kinh nghiệm", "년 경력")],
    [String(services.filter((s) => s.type === "tour").length), "", t("Private journeys", "Hành trình riêng", "프라이빗 여행")],
    ["16", "", t("Seats — up to", "Chỗ — xe tối đa", "인승까지")],
    ["0", "₫", t("Deposit required", "Tiền đặt cọc", "선금")],
  ];

  const tiles: { icon: IconName; title: string; body: string; to: string }[] = [
    {
      icon: "plane",
      title: t("Airport transfers", "Đưa đón sân bay", "공항 픽업·샌딩"),
      body: t("Meet & greet at Da Nang airport, any flight time, straight to your hotel.", "Đón tận sảnh sân bay Đà Nẵng mọi giờ bay, đưa thẳng về khách sạn.", "모든 항공편 시간에 다낭 공항에서 만나 호텔까지 바로 모십니다."),
      to: has("airport") ? href(locale, "tours", "/airport") : `${tours}?cat=transfer`,
    },
    {
      icon: "car",
      title: t("Private car by the day", "Thuê xe theo ngày", "일일 차량 대절"),
      body: t("Your own car and driver for as long as you need — 4, 7 or 16 seats.", "Xe riêng kèm tài xế theo ngày — 4, 7 hoặc 16 chỗ.", "필요한 만큼 전용 차량과 기사님을 — 4·7·16인승."),
      to: `${tours}?cat=transfer`,
    },
    {
      icon: "map",
      title: categoryLabels.day[locale],
      body: t("Ba Na Hills, Hoi An, Hue, Son Tra — one day, at your own pace.", "Bà Nà, Hội An, Huế, Sơn Trà — trọn một ngày theo nhịp của quý khách.", "바나힐, 호이안, 후에, 선짜 — 하루를 내 속도대로."),
      to: `${tours}?cat=day`,
    },
    {
      icon: "route",
      title: categoryLabels.multi[locale],
      body: t("2 to 6-day routes from one Da Nang hotel base, no changing rooms.", "Hành trình 2–6 ngày, lưu trú cố định một khách sạn ở Đà Nẵng.", "다낭 호텔 한 곳에 머무는 2~6일 일정."),
      to: `${tours}?cat=multi`,
    },
    {
      icon: "hotel",
      title: t("Hotels & tickets", "Hỗ trợ khách sạn & vé", "호텔 · 티켓 지원"),
      body: t("Optional help booking hotels, attraction tickets and local experiences.", "Hỗ trợ đặt khách sạn, vé tham quan và trải nghiệm địa phương khi quý khách cần.", "호텔, 관광지 티켓, 현지 체험 예약을 원하시면 도와드려요."),
      to: consult,
    },
    {
      icon: "sun",
      title: t("Tailor-made trips", "Tour theo yêu cầu", "맞춤 여행"),
      body: t("Tell us what you love — we build the route, stops and timing around you.", "Cho chúng tôi biết quý khách thích gì — lộ trình, điểm dừng và giờ giấc theo ý quý khách.", "좋아하는 것을 알려주세요. 코스와 시간을 맞춰 드려요."),
      to: has("custom") ? href(locale, "tours", "/custom") : consult,
    },
  ];

  const promises: [string, string][] = [
    [t("Private journeys", "Hành trình riêng", "프라이빗 여행"), t("No joining other tourists — just you and yours.", "Không ghép đoàn — chỉ quý khách và người thân.", "다른 여행객과 합류 없이, 오직 당신과 일행만.")],
    [t("Driver = local guide", "Tài xế kiêm hướng dẫn viên", "기사님이 곧 가이드"), t(`English-speaking driver-guides led by Mr. Lam, ${YEARS_EXPERIENCE}+ years on these roads.`, `Đội tài xế kiêm HDV giao tiếp tiếng Anh do anh Lâm dẫn dắt, hơn ${YEARS_EXPERIENCE} năm kinh nghiệm.`, `람 팀장이 이끄는 영어 소통 드라이버 가이드, ${YEARS_EXPERIENCE}년+ 경력.`)],
    [t("No forced shopping", "Không ép mua sắm", "쇼핑 강요 없음"), t("Your time is for the places and food you choose.", "Thời gian dành cho điểm đến và món ăn quý khách chọn.", "원하는 장소와 음식에만 시간을 쓰세요.")],
    [t("Pay on the last day", "Thanh toán ngày cuối", "마지막 날 결제"), t("No deposit. Your quote states clearly what is included.", "Không đặt cọc. Báo giá ghi rõ những gì đã bao gồm.", "선금 없음. 포함 사항은 견적서에 분명히 적어 드려요.")],
  ];

  const places = PLACE_SLUGS.map((s) => getDestination(s)).filter((d) => d != null);

  return (
    <div className="gd-page">
      <LightHero locale={locale} title={hero} lead={description} />

      {/* ---------- about ---------- */}
      <section className="gd-sec" id="about">
        <div className="gd-wrap">
          <div className="gd-about">
            <div className="gd-about-media">
              <div className="gd-img-a">
                <Image src="/images/places/road-trip.jpg" alt={t("Private car on the Hai Van Pass", "Xe riêng trên đèo Hải Vân", "하이번 고개를 달리는 전용 차량")} fill sizes="(max-width: 1020px) 80vw, 480px" />
              </div>
              <div className="gd-img-b">
                <Image src="/images/places/hoi-an-2.jpg" alt={t("Hoi An Ancient Town", "Phố cổ Hội An", "호이안 올드타운")} fill sizes="(max-width: 1020px) 40vw, 260px" />
              </div>
              <span className="gd-about-badge">
                <b>{YEARS_EXPERIENCE}+</b>
                <span>{t("Years on these roads", "Năm kinh nghiệm", "년 경력")}</span>
              </span>
            </div>
            <div>
              <p className="gd-kicker">{t("About Da Nang Driver-Guide", "Về Da Nang Driver-Guide", "Da Nang Driver-Guide 소개")}</p>
              <h2 className="gd-title">
                {t("Your driver is", "Tài xế cũng là", "기사님이 곧")} <em>{t("your local guide", "hướng dẫn viên của bạn", "현지 가이드")}</em>
              </h2>
              <p className="gd-quote">
                “{t("Your journey. Your pace. Your experience.", "Hành trình của bạn. Nhịp điệu của bạn. Trải nghiệm của bạn.", "당신의 여정. 당신의 속도. 당신의 경험.")}”
              </p>
              <p>
                {t(
                  `Mr. Lam leads a team of English-speaking driver-guides with more than ${YEARS_EXPERIENCE} years of experience across Da Nang, Hoi An and Hue. No need to hire a driver and a guide separately — we drive you safely, share the stories behind each place, suggest authentic food and help with hotels and tickets.`,
                  `Anh Lâm là Team Leader của đội ngũ tài xế kiêm hướng dẫn viên giao tiếp tiếng Anh, hơn ${YEARS_EXPERIENCE} năm kinh nghiệm khắp Đà Nẵng, Hội An và Huế. Quý khách không cần thuê riêng tài xế và HDV — chúng tôi vừa lái xe an toàn, vừa kể câu chuyện từng điểm đến, gợi ý quán ăn bản địa và hỗ trợ đặt khách sạn, vé tham quan.`,
                  `람 팀장은 다낭, 호이안, 후에에서 ${YEARS_EXPERIENCE}년 이상 경력을 쌓은 영어 소통 드라이버 가이드 팀을 이끌고 있어요. 기사와 가이드를 따로 구할 필요 없이 안전 운전, 현지 이야기, 맛집 추천, 호텔·티켓 지원까지 함께합니다.`,
                )}
              </p>
              <Link className="gd-link" href={consult}>
                {t("Talk to Mr. Lam", "Trao đổi với anh Lâm", "람 기사님과 상담")} <Icon name="arrow" />
              </Link>
            </div>
          </div>
          <div className="gd-stats">
            {stats.map(([n, suffix, label]) => (
              <div key={label} className="gd-stat">
                <strong>
                  {n}
                  {suffix && <sup>{suffix}</sup>}
                </strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- featured tours ---------- */}
      <section className="gd-sec is-paper" id="tours">
        <div className="gd-wrap">
          <GdHead
            kicker={t("Featured tours", "Tour nổi bật", "추천 투어")}
            title={
              <>
                {t("Most-loved", "Hành trình", "가장 사랑받는")} <em>{t("private journeys", "được yêu thích", "프라이빗 여행")}</em>
              </>
            }
            lead={t(
              "Hand-picked routes, each led by your own driver-guide. Every plan can be adjusted to your pace.",
              "Những lộ trình chọn lọc, mỗi chuyến có tài xế kiêm HDV riêng. Lịch trình luôn điều chỉnh được theo nhịp của quý khách.",
              "엄선한 코스, 전담 드라이버 가이드와 함께. 모든 일정은 원하는 속도에 맞춰 조정할 수 있어요.",
            )}
            aside={
              <Link className="gd-link" href={tours}>
                {t("All tours", "Xem tất cả tour", "전체 투어")} <Icon name="arrow" />
              </Link>
            }
          />
          <div className="gd-cards">
            {featured.map((tour) => (
              <GdTourCard key={tour.id} locale={locale} tour={tour} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- destinations ---------- */}
      <section className="gd-places">
        <div className="gd-places-bg" aria-hidden="true">
          <Image src="/images/places/da-nang.jpg" alt="" fill sizes="100vw" />
        </div>
        <div className="gd-wrap">
          <GdHead
            light
            kicker={t("Explore Central Vietnam", "Khám phá miền Trung", "베트남 중부 탐험")}
            title={
              <>
                {t("Where shall", "Hôm nay", "오늘은")} <em>{t("we go today?", "mình đi đâu?", "어디로 갈까요?")}</em>
              </>
            }
            lead={t(
              "Heritage towns, mountain passes and quiet beaches — all within a comfortable drive of Da Nang.",
              "Phố cổ di sản, đèo núi hùng vĩ và những bãi biển yên bình — tất cả chỉ cách Đà Nẵng một chặng xe thoải mái.",
              "유산 마을, 산악 고개, 한적한 해변 — 모두 다낭에서 편안한 거리에 있어요.",
            )}
          />
          <div className="gd-places-grid">
            {places.map((p) => (
              <Link key={p.slug} className="gd-place" href={`${tours}?dest=${p.slug}`}>
                <Image src={`/images/${p.image}`} alt="" fill sizes="(max-width: 720px) 46vw, (max-width: 1180px) 30vw, 200px" />
                <span className="gd-place-text">
                  <b>{p.name[locale]}</b>
                  <small>
                    {p.distance.km > 0 ? `${p.distance.km} km · ` : ""}
                    {t("View tours", "Xem tour", "투어 보기")}
                  </small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- services ---------- */}
      <section className="gd-sec" id="services">
        <div className="gd-wrap">
          <GdHead
            center
            kicker={t("Services", "Dịch vụ & tiện ích", "서비스")}
            title={
              <>
                {t("Everything for", "Mọi thứ cho", "편안한 여행을 위한")} <em>{t("an easy trip", "chuyến đi nhẹ nhàng", "모든 것")}</em>
              </>
            }
          />
          <div className="gd-services">
            {tiles.map((tile) => (
              <div key={tile.title} className="gd-service">
                <span className="gd-service-ico">
                  <Icon name={tile.icon} />
                </span>
                <h3>{tile.title}</h3>
                <p>{tile.body}</p>
                <Link className="gd-card-go" href={tile.to} aria-label={tile.title}>
                  {t("Discover", "Tìm hiểu", "자세히")} <Icon name="arrow" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- why us ---------- */}
      <section className="gd-sec is-navy">
        <div className="gd-wrap">
          <GdHead
            light
            kicker={t("Why travel with us", "Vì sao chọn chúng tôi", "왜 우리와 함께할까요")}
            title={
              <>
                {t("Quiet luxury,", "Sang trọng tinh tế,", "조용한 럭셔리,")} <em>{t("honest service", "phục vụ tận tâm", "정직한 서비스")}</em>
              </>
            }
          />
          <div className="gd-why">
            {promises.map(([title, body], i) => (
              <article key={title}>
                <b>0{i + 1}</b>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- gallery ---------- */}
      <section className="gd-sec is-paper">
        <div className="gd-wrap">
          <GdHead
            kicker={t("Travel experience", "Khoảnh khắc hành trình", "여행의 순간")}
            title={
              <>
                {t("Moments along", "Những khoảnh khắc", "길 위의")} <em>{t("the road", "trên đường đi", "순간들")}</em>
              </>
            }
            aside={
              <Link className="gd-link" href={href(locale, "videos")}>
                {t("Watch videos", "Xem video", "영상 보기")} <Icon name="arrow" />
              </Link>
            }
          />
          <div className="gd-mosaic">
            {MOSAIC.map(([src, caption]) => (
              <figure key={src}>
                <Image src={`/images/${src}`} alt={caption[locale]} fill sizes="(max-width: 720px) 46vw, 30vw" />
                <figcaption>{caption[locale]}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- free consultation ---------- */}
      <section className="gd-sec" id="booking">
        <div className="gd-wrap">
          <GdHead
            center
            kicker={t("Free consultation", "Tư vấn miễn phí", "무료 상담")}
            title={
              <>
                {t("Plan your trip in", "Lên lịch trình chỉ với", "다섯 가지 질문으로")} <em>{t("five questions", "5 câu hỏi", "여행 계획")}</em>
              </>
            }
            lead={t(
              "Answer a few questions and Mr. Lam replies with a personal itinerary and price — no deposit.",
              "Trả lời vài câu hỏi, anh Lâm sẽ gửi lịch trình và báo giá riêng — không cần đặt cọc.",
              "몇 가지 질문에 답하시면 람 기사님이 맞춤 일정과 견적을 보내드려요. 선금은 없어요.",
            )}
          />
          <ConsultWizard
            locale={locale}
            minDate={todayInVietnam()}
            services={services.map((s) => ({ id: s.id, label: s.name }))}
            contact={{ whatsapp: links.whatsapp, zalo: links.zalo, phone: settings.phone, phoneHref: links.phone }}
          />
        </div>
      </section>

      {/* CMS blocks have no Korean column yet: on /ko they show in English. */}
      {content.length > 0 && (
        <section className="gd-sec is-tight is-paper">
          <div className="gd-wrap">
            {content.map((c) => (
              <div key={c.id} className="gd-block">
                <h2>{pick(locale, c.title, c.titleVi)}</h2>
                <p>{pick(locale, c.body, c.bodyVi)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <GdCta locale={locale} settings={settings} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(agencyJsonLd(locale, settings)) }} />
      <SiteEffects />
    </div>
  );
}
