import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { todayInVietnam } from "@/lib/booking";
import { getCatalog, SIGNATURE_TOUR_ID } from "@/lib/catalog";
import { pick, translator, type Locale } from "@/lib/i18n";
import { getDestination } from "@/lib/destinations";
import { contactLinks, FACEBOOK_URL, href, marketFor, section, YEARS_EXPERIENCE } from "@/lib/market";
import { agencyJsonLd } from "@/lib/seo";
import { l3, viewDays, viewHero, viewServices } from "@/lib/views";
import { SectionHead } from "./blocks";
import { cssVars } from "./hero-art";
import { CarIcon, Icon, type IconName } from "./icons";
import { SiteEffects } from "./site-effects";
import { Stories } from "./stories";
import { TourCard, Tours } from "./tours";
import { HomeHero } from "./themes/heroes";
import { VideoReel } from "./video-reel";
import { TravelServices } from "./travel-services";
import { TripStudio } from "./trip-studio";

const PLACES: Record<Locale, string[]> = {
  en: ["Da Nang", "Hoi An", "Hue", "Ba Na Hills", "My Son", "Hai Van Pass", "Marble Mountains", "Son Tra"],
  vi: ["Đà Nẵng", "Hội An", "Huế", "Bà Nà Hills", "Mỹ Sơn", "Đèo Hải Vân", "Ngũ Hành Sơn", "Sơn Trà"],
  ko: ["다낭", "호이안", "후에", "바나힐", "미선 유적", "하이번 고개", "오행산", "선짜 반도"],
};

/** Home: the one-page landing — hero, stories, videos, tours, 5-day journey, fleet, Mr. Lam, booking form. */
export async function Home({ locale }: { locale: Locale }) {
  await connection(); // request-time: fresh "today" for the date picker, catalog from the memory cache
  const catalog = await getCatalog();
  const { settings, content } = catalog;
  const itinerary = catalog.services.some((service) => service.id === SIGNATURE_TOUR_ID) ? catalog.itinerary : [];
  const t = translator(locale);
  const vi = locale === "vi";
  const ko = locale === "ko";
  const services = viewServices(locale, catalog.services);
  const bestSelling = services.filter((s) => s.type === "tour" && s.featured);
  const days = viewDays(locale, itinerary);
  const { hero, description } = viewHero(locale, settings);
  const { whatsapp, zalo, phone } = contactLinks(settings);
  const minDate = todayInVietnam();
  const contact = settings.contact ?? "Mr. Lam";
  const theme = marketFor(locale).theme;
  const heroImages = days.length ? days.map((d) => d.image) : ["places/hoi-an.jpg", "places/ba-na-hills.jpg", "places/hue.jpg"];
  const orbitImages = itinerary.length
    ? itinerary.map((d) => d.image || `day-${d.dayNumber}.webp`)
    : ["day-1.webp", "day-2.webp", "day-3.webp", "day-4.webp", "day-5.webp"];

  const manifesto = t(
    "We do not simply drive you from place to place. We open the doors of Central Vietnam — misty mountain passes, lantern-lit rivers and imperial gardens — at the pace your heart chooses.",
    "Mỗi chuyến đi dành riêng cho nhóm của quý khách — giờ khởi hành, điểm đón và thời gian tham quan đều linh hoạt, để miền Trung được khám phá đúng theo nhịp của quý khách.",
    "우리는 단순히 이곳에서 저곳으로 모셔다 드리지 않습니다. 안개 낀 고개, 등불이 반짝이는 강, 고즈넉한 황궁 — 베트남 중부의 문을 당신의 마음이 원하는 속도로 열어 드립니다.",
  );
  const promises: [IconName, string, string][] = [
    ["shield", t("Private journeys", "Hành trình riêng", "프라이빗 여행"), t("No joining other tourists — just you and yours.", "Không ghép đoàn — chỉ quý khách và người thân.", "다른 여행객과 합류 없이, 오직 당신과 일행만.")],
    ["chat", t("Your driver is your guide", "Hướng dẫn viên kiêm lái xe", "기사님이 곧 가이드"), t("A local who knows every road — and the story behind it.", "Gợi ý điểm chụp ảnh, quán ăn địa phương và khung giờ tham quan hợp lý.", "모든 길과 그 뒤의 이야기를 아는 현지인.")],
    ["wallet", t("No forced shopping", "Không ép mua sắm", "쇼핑 강요 없음"), t("Your time is for places and experiences you choose.", "Dành thời gian cho những điểm đến và trải nghiệm bạn chọn.", "원하는 장소와 체험에 여행 시간을 쓰세요.")],
    ["sun", t("Made around you", "Linh hoạt theo bạn", "나에게 맞춘 일정"), t("Adjust pickup times, stops and pace with your driver-guide.", "Thống nhất giờ đón, điểm dừng và nhịp tham quan cùng hướng dẫn viên kiêm lái xe.", "드라이버 가이드와 픽업 시간, 코스, 여행 속도를 조정하세요.")],
  ];
  const fleet: [4 | 7 | 16, string, string][] = [
    [4, "Sedan", t("Couples & business travel", "Cặp đôi & công tác", "커플 & 출장")],
    [7, "SUV / MPV", t("Families & small groups", "Gia đình & nhóm nhỏ", "가족 & 소규모 그룹")],
    [16, "Minivan", t("Groups & events", "Đoàn & sự kiện", "단체 & 행사")],
  ];
  const stats: [number, string, string][] = [
    [YEARS_EXPERIENCE, "+", t("Years of experience", "Năm kinh nghiệm", "년 이상 경력")],
    [3, "", t("Core destinations", "Điểm đến chính", "주요 여행지")],
    [16, "", t("Seats — up to, private", "Chỗ — xe riêng tối đa", "인승까지 전용 차량")],
    [0, theme === "hanji" ? "원" : " ₫", t("Deposit required", "Tiền đặt cọc", "선금")],
  ];

  return (
    <>
      <HomeHero locale={locale} title={hero} lead={description} contact={contact} settings={settings} images={heroImages} orbit={orbitImages} />

      {bestSelling.length > 0 && (
        <section className="section best-selling" id="best-selling" aria-labelledby="best-selling-title">
          <div className="best-selling-intro">
            <div>
              <p className="eyebrow reveal">01 / PREMIUM &amp; TAILOR-MADE</p>
              <h2 id="best-selling-title" className="reveal">Best selling <em>Tour</em></h2>
              <p className="best-selling-lead reveal">{t(
                "From unique countryside slow-travel to 2–6 day private journeys. Every route is led by your own English-speaking driver-guide with 15+ years of local experience.",
                "Từ trải nghiệm đồng quê mới lạ đến các hành trình 2–6 ngày trọn vẹn. Mọi chuyến đi đều có xe riêng cùng tài xế kiêm hướng dẫn viên hơn 15 năm kinh nghiệm.",
                "특별한 전원 슬로우 트래블부터 2~6일 프라이빗 여정까지. 15년 이상 경력의 영어 소통 드라이버 가이드가 함께합니다.",
              )}</p>
            </div>
            <Link className="link-btn reveal" href="#tours">{t("Explore all tours", "Xem tất cả hành trình", "전체 투어 보기")} <Icon name="arrow" /></Link>
          </div>
          <div className="cards best-selling-grid">
            {bestSelling.map((service, i) => (
              <TourCard key={service.id} locale={locale} service={service} delay={(i % 3) * 90} index={i + 1} />
            ))}
          </div>
          <div className="best-selling-assurance reveal">
            <span><Icon name="shield" />{t("100% private · No joining groups", "100% đi riêng · Không ghép đoàn", "100% 단독 · 단체 합류 없음")}</span>
            <span><Icon name="chat" />{t("Driver-guide · 15+ years experience", "Tài xế kiêm HDV · Kinh nghiệm 15+ năm", "드라이버 가이드 · 15년+ 경력")}</span>
            <span><Icon name="wallet" />{t("No forced shopping · 4–16 seats", "Không ép mua sắm · Xe 4–16 chỗ", "쇼핑 강요 없음 · 4~16인승")}</span>
            <span><Icon name="sun" />{t("Flexible pace · Hotel & ticket support", "Lịch trình linh hoạt · Hỗ trợ KS & vé", "유연한 일정 · 호텔·티켓 지원")}</span>
          </div>
        </section>
      )}

      <TeamBand locale={locale} />

      {/* ---------- tours ---------- */}
      <section className="section tours" id="tours">
        <SectionHead
          eyebrow={t("02 / ALL PRIVATE EXPERIENCES", "02 / TẤT CẢ HÀNH TRÌNH RIÊNG", "02 / 모든 프라이빗 여행")}
          title={
            vi ? (
              <>
                Khám phá theo <em>nhịp</em> của bạn
              </>
            ) : ko ? (
              <>
                <em>나만의 속도</em>로 떠나는 여행
              </>
            ) : (
              <>
                Explore at <em>your</em> pace
              </>
            )
          }
        />
        <Tours locale={locale} services={services} />
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...PLACES[locale], ...PLACES[locale]].map((p, i) => (
            <span key={i}>
              <span>{p}</span> <b>{theme === "hanji" ? "●" : theme === "royal" ? "◆" : "✦"}</b>
            </span>
          ))}
        </div>
      </div>

      {/* ---------- manifesto ---------- */}
      <section className="manifesto" id="manifesto">
        <p className="eyebrow reveal">{t("OUR PROMISE", "LỜI HỨA CỦA CHÚNG TÔI", "우리의 약속")}</p>
        <p className="manifesto-text">
          {manifesto.split(" ").map((w, i) => (
            <span key={i}>
              <span className="mw">{w}</span>{" "}
            </span>
          ))}
        </p>
        <div className="stats">
          {stats.map(([n, suffix, label], i) => (
            <div key={label} className="stat reveal" style={cssVars({ "--d": `${i * 120}ms` })}>
              <strong data-count={n} data-suffix={suffix}>
                {n}{suffix}
              </strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- stories reel ---------- */}
      <section className="section stories" id="stories">
        <Stories locale={locale} />
      </section>

      {/* ---------- video reel ---------- */}
      <section className="video-sec" id="videos">
        <div className="section">
          <VideoReel locale={locale} />
        </div>
      </section>

      {ko && <KoreanPicks locale={locale} />}
      {vi && <VietRoutes settings={settings} />}

      {/* ---------- signature journey: Dark Coastal Asymmetric Editorial Bento ---------- */}
      {days.length > 0 && (
        <section className="journey bento-journey" id="itinerary">
          <div className="bento-glow" aria-hidden="true" />
          <div className="section">
            <div className="section-head bento-head">
              <div>
                <p className="eyebrow light reveal">03 / SIGNATURE EXPERIENCE · 5D4N</p>
                <h2 className="reveal">
                  {vi ? (
                    <>
                      Năm ngày, <em>một</em> câu chuyện khó quên
                    </>
                  ) : ko ? (
                    <>
                      5일, 잊지 못할 <em>하나의</em> 이야기
                    </>
                  ) : (
                    <>
                      Five days, <em>one</em> unforgettable story
                    </>
                  )}
                </h2>
                <p className="bento-lead reveal">
                  {t(
                    "Stay comfortably at your chosen hotel in Da Nang while our private driver-guide connects Son Tra, Ba Na Hills, Hoi An and Imperial Hue at your own rhythm.",
                    "Nghỉ tại khách sạn yêu thích ở Đà Nẵng suốt hành trình, để xe riêng cùng tài xế kiêm hướng dẫn viên đưa quý khách chạm trọn Sơn Trà, Bà Nà, Hội An và cố đô Huế.",
                    "다낭 호텔에 편안히 머물며 전용 차량과 드라이버 가이드와 함께 선짜, 바나힐, 호이안, 후에를 여유롭게 연결하는 대표 여정입니다.",
                  )}
                </p>
              </div>
              <div className="bento-head-actions reveal">
                <Link className="bento-link-ghost" href={href(locale, "tours", `/${SIGNATURE_TOUR_ID}`)}>
                  {t("View full 5-day route", "Xem chi tiết lịch trình", "5일 일정 전체 보기")} <Icon name="arrow" />
                </Link>
                <button type="button" className="button" data-book="5-day">
                  {t("Customize this tour", "Tùy chỉnh tour này", "이 투어 맞춤 설정")} <Icon name="arrow" />
                </button>
              </div>
            </div>

            <div className={`bento-grid${days.length >= 5 ? " is-five" : ""}`}>
              {days.map((d, i) => (
                <Link
                  key={d.dayNumber}
                  href={href(locale, "tours", `/${SIGNATURE_TOUR_ID}`)}
                  className={`bento-card${i === 0 ? " is-lead" : ""} reveal`}
                  style={cssVars({ "--d": `${i * 80}ms` })}
                >
                  <Image
                    src={`/images/${d.image}`}
                    alt={d.title}
                    fill
                    sizes={i === 0 ? "(max-width: 900px) 92vw, 560px" : "(max-width: 900px) 92vw, 360px"}
                  />
                  <span className="bento-shade" aria-hidden="true" />
                  <div className="bento-content">
                    <span className="bento-day-pill">
                      {t("DAY", "NGÀY", "DAY")} {String(d.dayNumber).padStart(2, "0")}
                    </span>
                    <h3>{d.title}</h3>
                    <p>{d.details}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- promise ---------- */}
      <section className="section promise">
        {promises.map(([icon, title, body], i) => (
          <article key={icon} className="reveal" style={cssVars({ "--d": `${i * 110}ms` })}>
            <Icon name={icon} className="big" />
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </section>

      <TravelServices locale={locale} whatsapp={whatsapp} zalo={zalo} />

      {/* ---------- fleet ---------- */}
      <section className="section fleet-sec" id="fleet">
        <div className="section-head">
          <div>
            <p className="eyebrow reveal">PRIVATE FLEET</p>
            <h2 className="reveal">
              {vi ? (
                <>
                  Xe phù hợp <em>mọi</em> hành trình
                </>
              ) : ko ? (
                <>
                  <em>모든</em> 여정에 맞는 차량
                </>
              ) : (
                <>
                  A vehicle for <em>every</em> journey
                </>
              )}
            </h2>
          </div>
        </div>
        <div className="fleet">
          {fleet.map(([n, label, who], i) => (
            <article key={n} className="reveal" style={cssVars({ "--d": `${i * 120}ms` })}>
              <span className="seat">{n}</span>
              <CarIcon seats={n} />
              <h3>
                {ko ? `${n}인승` : `${n}-${t("seater", "chỗ")}`} · {label}
              </h3>
              <p>
                {who} — {t("safe, air-conditioned, spotless.", "an toàn, máy lạnh, sạch sẽ.", "안전하고 시원하며 깨끗합니다.")}
              </p>
              <button type="button" className="link-btn" data-vehicle={n}>
                {t("Request quote", "Nhận báo giá", "견적 요청")} <Icon name="arrow" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- about: Vinhomes-inspired Ivory Editorial Collage Spread ---------- */}
      <section className="section about editorial-about" id="about">
        <div className="about-collage reveal">
          <div className="about-frame" aria-hidden="true" />
          <span className="about-badge">
            <b>{YEARS_EXPERIENCE}+</b>
            <span>{t("YEARS · DA NANG · HOI AN · HUE", "NĂM · ĐÀ NẴNG · HỘI AN · HUẾ", "년+ · 다낭 · 호이안 · 후에")}</span>
          </span>
          <div className="about-photo-main" data-parallax=".05">
            <Image
              src="/images/places/road-trip.jpg"
              alt={t(
                "Private cars winding along the lush emerald curve of Hai Van Pass between Da Nang and Hue",
                "Xe riêng lăn bánh êm ái qua cung đường đèo Hải Vân xanh mướt giữa Đà Nẵng và Huế",
                "다낭과 후에를 잇는 푸른 하이번 고개 길을 달리는 프라이빗 차량",
              )}
              fill
              sizes="(max-width: 900px) 92vw, 480px"
            />
          </div>
          <div className="about-photo-inset">
            <Image
              src="/images/places/hoi-an-2.jpg"
              alt={t(
                "Golden heritage shophouses and wooden boats along the sunlit Hoai River in Hoi An",
                "Những dãy nhà cổ tường vàng và thuyền gỗ yên bình bên sông Hoài phố cổ Hội An",
                "햇살 아래 호이안 고대 마을과 강변 목선 풍경",
              )}
              fill
              sizes="(max-width: 900px) 48vw, 240px"
            />
          </div>
        </div>
        <div className="about-copy">
          <p className="eyebrow reveal">
            {t(`04 / TEAM LEADER · ${YEARS_EXPERIENCE}+ YEARS`, `04 / TEAM LEADER · ${YEARS_EXPERIENCE}+ NĂM KINH NGHIỆM`, `04 / 팀 리더 · 경력 ${YEARS_EXPERIENCE}년+`)}
          </p>
          <h2 className="reveal">
            {ko ? null : t("Meet ", "Gặp gỡ ")}
            <em>{vi ? "anh Lâm" : contact}</em>
            {ko ? " 기사님을 소개합니다" : null}
          </h2>
          <blockquote className="reveal">
            “{t("Your journey. Your pace. Your experience.", "Hành trình của bạn. Nhịp điệu của bạn. Trải nghiệm của bạn.", "당신의 여정. 당신의 속도. 당신의 경험.")}”
          </blockquote>
          <p className="reveal">
            {t(
              `Born and raised in Central Vietnam, Mr. Lam leads a team of driver-guides with more than ${YEARS_EXPERIENCE} years of experience — he is your guide behind the wheel. From the Hai Van Pass to the lanterns of Hoi An and the gates of Imperial Hue, he knows the photo stops, the hidden noodle shops and the quiet hours before the crowds arrive.`,
              `Anh Lâm là Team Leader của đội ngũ tài xế kiêm hướng dẫn viên, với hơn ${YEARS_EXPERIENCE} năm kinh nghiệm địa phương khắp miền Trung. Anh trực tiếp tư vấn lịch trình, gợi ý điểm dừng chụp ảnh, quán ăn bản địa và khung giờ tham quan phù hợp với từng nhóm.`,
              `베트남 중부에서 나고 자란 람 기사님은 ${YEARS_EXPERIENCE}년 이상 경력의 드라이버 가이드 팀을 이끄는 팀 리더이자, 운전대를 잡은 가이드입니다. 하이번 고개부터 호이안의 등불, 후에 황궁의 문까지 — 사진 명소, 숨은 국숫집, 그리고 인파가 몰리기 전의 한적한 시간을 알고 있습니다.`,
            )}
          </p>
          <p className="reveal">
            {t(
              "Every trip is private and planned around you: no deposit, and you pay on the last day. Follow our Facebook page “Da Nang – Hoi An & Hue Private Driver Guide” to see real journeys with travellers like you.",
              "Mỗi chuyến đi dành riêng cho nhóm của quý khách: báo giá rõ ràng theo lịch trình và loại xe, không yêu cầu đặt cọc, thanh toán vào ngày cuối hành trình. Theo dõi trang Facebook “Da Nang – Hoi An & Hue Private Driver Guide” để xem những hành trình thật cùng du khách.",
              "모든 여행은 프라이빗하게, 오직 당신에게 맞춰 계획됩니다. 선금 없이 마지막 날 결제하세요. 페이스북 페이지 “Da Nang – Hoi An & Hue Private Driver Guide”에서 여행자들과 함께한 진짜 여정을 확인하세요.",
            )}
          </p>

          <div className="about-specs reveal">
            <div>
              <span aria-hidden="true">✦</span>
              <strong>{t("Driver & Guide in one", "Tài xế kiêm HDV")}</strong>
              <small>{t(`${YEARS_EXPERIENCE}+ years local expertise`, `Hơn ${YEARS_EXPERIENCE} năm dẫn khách miền Trung`, `${YEARS_EXPERIENCE}년+ 현지 전문 경력`)}</small>
            </div>
            <div>
              <span aria-hidden="true">✦</span>
              <strong>{t("100% private groups", "100% đi riêng")}</strong>
              <small>{t("Flexible hours, no joining strangers", "Linh hoạt giờ đón, không ghép đoàn", "유연한 시간, 단독 진행")}</small>
            </div>
            <div>
              <span aria-hidden="true">✦</span>
              <strong>{t("No forced shopping", "Không ép mua sắm")}</strong>
              <small>{t("4 · 7 · 16-seat modern A/C cars", "Xe riêng 4 · 7 · 16 chỗ đời mới", "4·7·16인승 최신 전용 차량")}</small>
            </div>
          </div>

          <div className="about-cta reveal">
            <a className="button" href={whatsapp} target="_blank" rel="noopener">
              WhatsApp · {settings.phone}
            </a>
            <a className="ghost-dark" href={FACEBOOK_URL} target="_blank" rel="noopener">
              Facebook · {t("Follow our journeys", "Xem hành trình", "여행 보기")} <Icon name="arrow" />
            </a>
          </div>
        </div>
      </section>

      {/* ---------- booking (Interactive 3D Trip Concierge Studio) ---------- */}
      <TripStudio
        locale={locale}
        minDate={minDate}
        services={services.map((s) => ({ id: s.id, label: s.name, type: s.type }))}
        whatsapp={whatsapp}
        zalo={zalo}
        phone={phone}
      />

      {/* CMS blocks have no Korean column yet: on /ko they show in English. */}
      {content.map((c) => (
        <section key={c.id} className="section content-sec">
          <h2 className="reveal">{pick(locale, c.title, c.titleVi)}</h2>
          <p className="reveal">{pick(locale, c.body, c.bodyVi)}</p>
        </section>
      ))}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(agencyJsonLd(locale, settings)) }} />
      <SiteEffects />
    </>
  );
}

/* ---------- KO only: trip styles + photo spots ---------- */
function KoreanPicks({ locale }: { locale: Locale }) {
  const styles: { tag: string; title: string; body: string; image: string; to: string }[] = [
    { tag: "FAMILY", title: "가족 · 효도여행", body: "부모님, 아이와 함께. 넉넉한 7·16인승 차량과 쉬엄쉬엄 여유로운 일정.", image: "places/ba-na-hills.jpg", to: href(locale, "tours", "/5-day") },
    { tag: "COUPLE", title: "커플 · 허니문", body: "둘만의 속도로. 호이안 등불 야경과 해 질 녘 해변을 오붓하게.", image: "places/hoi-an.jpg", to: href(locale, "tours", "/heritage") },
    { tag: "GOLF", title: "골프 여행", body: "골프장 이동과 공항 픽업을 전용 차량으로. 인원과 골프백에 맞춰 차량을 골라요.", image: "places/road-trip.jpg", to: section(locale, "fleet") },
    { tag: "PHOTO", title: "인생샷 투어", body: "골든브릿지, 호이안 등불 거리, 후에 황궁. 사진 명소만 콕콕 짚어 드려요.", image: "places/hue.jpg", to: href(locale, "tours", "/custom") },
  ];
  const spots = ["ba-na-hills", "hoi-an", "hue", "son-tra", "hai-van-pass"].map((s) => getDestination(s)).filter((d) => !!d);
  return (
    <>
      <section className="section ko-styles">
        <SectionHead
          eyebrow="TRAVEL STYLE"
          title={
            <>
              어떤 여행을 <em>꿈꾸세요?</em>
            </>
          }
        />
        <div className="style-grid">
          {styles.map((s, i) => (
            <Link key={s.tag} href={s.to} className="style-card reveal" style={cssVars({ "--d": `${i * 90}ms` })}>
              <Image src={`/images/${s.image}`} alt="" fill sizes="(max-width: 650px) 92vw, 340px" />
              <span className="style-tag">{s.tag}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                <span className="style-more">
                  자세히 <Icon name="arrow" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="section ko-spots">
        <SectionHead
          eyebrow="PHOTO SPOT"
          title={
            <>
              인생샷 스팟 <em>BEST 5</em>
            </>
          }
          aside={<p className="muted">기사님이 사진 찍기 좋은 시간과 자리를 알려드려요.</p>}
        />
        <ol className="spot-list">
          {spots.map((d, i) => (
            <li key={d.slug} className="reveal" style={cssVars({ "--d": `${i * 80}ms` })}>
              <Link href={href(locale, "tours", `/${d.tours[0] ?? "custom"}`)}>
                <span className="spot-rank">{i + 1}</span>
                <span className="spot-img">
                  <Image src={`/images/${d.image}`} alt="" fill sizes="160px" />
                </span>
                <span className="spot-text">
                  <b>{l3(locale, d.name)}</b>
                  <small>{l3(locale, d.photoSpots[0])}</small>
                </span>
                <Icon name="arrow" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

/* ---------- the driver-guide team — the headline selling point ---------- */
function TeamBand({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return (
    <section className="team" aria-label={t("Your driver-guide team", "Đội ngũ hướng dẫn viên kiêm lái xe", "드라이버 가이드 팀")}>
      <div className="team-num reveal">
        {YEARS_EXPERIENCE}
        <sup>+</sup>
      </div>
      <div className="reveal" style={cssVars({ "--d": "120ms" })}>
        <p className="eyebrow">{t(`OVER ${YEARS_EXPERIENCE} YEARS EXPERIENCE · DRIVER & GUIDE IN ONE`, `KINH NGHIỆM TRÊN ${YEARS_EXPERIENCE} NĂM · TÀI XẾ KIÊM HƯỚNG DẪN VIÊN`, `${YEARS_EXPERIENCE}년+ 경력 · 기사 겸 현지 가이드`)}</p>
        <h2>
          {t(
            "Your driver is also your personal local guide — led by Mr. Lam",
            "Đội ngũ tài xế kiêm hướng dẫn viên, hơn 15 năm kinh nghiệm địa phương, dẫn dắt bởi anh Lâm",
            "운전과 가이드를 한 번에 — 15년+ 경력 람 팀장의 드라이버 가이드",
          )}
        </h2>
        <p>
          {t(
            `No need to hire a driver and a tour guide separately. With over ${YEARS_EXPERIENCE} years of experience across Da Nang, Hoi An and Hue, our English-speaking driver-guides drive you safely, share local stories, suggest authentic food and help with hotels & tickets.`,
            `Dịch vụ bên anh Lâm có tài xế kiêm luôn hướng dẫn viên giao tiếp tiếng Anh — quý khách không cần thuê riêng hai người. Hơn ${YEARS_EXPERIENCE} năm kinh nghiệm dẫn khách khắp Đà Nẵng, Hội An và Huế: am hiểu đường đi, khung giờ đẹp, quán ăn bản địa và hỗ trợ đặt khách sạn, vé tham quan.`,
            `기사와 가이드를 따로 예약할 필요가 없습니다. 다낭, 호이안, 후에에서 ${YEARS_EXPERIENCE}년 이상 경력을 쌓은 영어 소통 드라이버 가이드가 안전 운전부터 현지 이야기, 맛집 추천, 호텔·티켓 지원까지 함께합니다.`,
          )}
        </p>
        <div className="team-tags">
          <span>{t("Driver = Tour Guide", "Tài xế kiêm HDV luôn", "기사 겸 현지 가이드")}</span>
          <span>{t(`${YEARS_EXPERIENCE}+ years experience`, `Kinh nghiệm trên ${YEARS_EXPERIENCE} năm`, `${YEARS_EXPERIENCE}년 이상 경력`)}</span>
          <span>{t("4 · 7 · 16-seat private cars", "Xe riêng 4 · 7 · 16 chỗ", "4 · 7 · 16인승 전용 차량")}</span>
          <span>{t("No forced shopping", "Không ép mua sắm", "쇼핑 강요 없음")}</span>
        </div>
      </div>
      <a className="button reveal" href="#booking" style={cssVars({ "--d": "240ms" })}>
        {t("Plan with us", "Nhận tư vấn", "맞춤 여행 상담")} <Icon name="arrow" />
      </a>
    </section>
  );
}

/* ---------- VI only: popular car routes with one-tap Zalo ---------- */
function VietRoutes({ settings }: { settings: Parameters<typeof contactLinks>[0] }) {
  const links = contactLinks(settings);
  const routes: [string, string, string][] = [
    ["Sân bay Đà Nẵng ⇄ Khách sạn", "Đón tiễn tận nơi, mọi giờ bay", "airport"],
    ["Đà Nẵng ⇄ Hội An", "Khoảng 30 km · ~45 phút", "private-car"],
    ["Đà Nẵng ⇄ Bà Nà Hills", "Khoảng 40 km · ~50 phút", "bana"],
    ["Đà Nẵng ⇄ Huế (qua đèo Hải Vân)", "Khoảng 100 km · dừng chụp ảnh dọc đường", "hue"],
  ];
  return (
    <section className="section vi-routes">
      <SectionHead
        eyebrow="THUÊ XE THEO TUYẾN"
        title={
          <>
            Tuyến xe <em>được đặt nhiều</em>
          </>
        }
        aside={<p className="muted">Xe 4 · 7 · 16 chỗ. Nhắn Zalo để nhận giá theo ngày đi và số người.</p>}
      />
      <div className="route-list">
        {routes.map(([name, note, service], i) => (
          <div key={name} className="route reveal" style={cssVars({ "--d": `${i * 80}ms` })}>
            <span className="route-no">0{i + 1}</span>
            <div>
              <b>{name}</b>
              <small>{note}</small>
            </div>
            <div className="route-actions">
              <a className="button small" href={links.zalo} target="_blank" rel="noopener">
                Nhắn Zalo
              </a>
              <button type="button" className="link-btn" data-book={service}>
                Đặt xe <Icon name="arrow" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
