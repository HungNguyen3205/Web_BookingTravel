import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { todayInVietnam } from "@/lib/booking";
import { getCatalog } from "@/lib/catalog";
import { pick, translator, type Locale } from "@/lib/i18n";
import { getDestination } from "@/lib/destinations";
import { contactLinks, FACEBOOK_URL, href, marketFor, section, YEARS_EXPERIENCE } from "@/lib/market";
import { l3, viewDays, viewHero, viewServices } from "@/lib/views";
import { SectionHead } from "./blocks";
import { BookingForm } from "./booking-form";
import { cssVars } from "./hero-art";
import { CarIcon, Icon, type IconName } from "./icons";
import { Journey } from "./journey";
import { SiteEffects } from "./site-effects";
import { Stories } from "./stories";
import { Tours } from "./tours";
import { HomeHero } from "./themes/heroes";
import { VideoReel } from "./video-reel";
import { TravelServices } from "./travel-services";

const PLACES: Record<Locale, string[]> = {
  en: ["Da Nang", "Hoi An", "Hue", "Ba Na Hills", "My Son", "Hai Van Pass", "Marble Mountains", "Son Tra"],
  vi: ["Đà Nẵng", "Hội An", "Huế", "Bà Nà Hills", "Mỹ Sơn", "Đèo Hải Vân", "Ngũ Hành Sơn", "Sơn Trà"],
  ko: ["다낭", "호이안", "후에", "바나힐", "미선 유적", "하이번 고개", "오행산", "선짜 반도"],
};

/** Home: the one-page landing — hero, stories, videos, tours, 5-day journey, fleet, Mr. Lam, booking form. */
export async function Home({ locale }: { locale: Locale }) {
  await connection(); // request-time: fresh "today" for the date picker, catalog from the memory cache
  const catalog = await getCatalog();
  const { settings, itinerary, content } = catalog;
  const t = translator(locale);
  const vi = locale === "vi";
  const ko = locale === "ko";
  const services = viewServices(locale, catalog.services);
  const days = viewDays(locale, itinerary);
  const { hero, description } = viewHero(locale, settings);
  const { whatsapp } = contactLinks(settings);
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
    ["wallet", t("No deposit", "Không đặt cọc", "선금 없음"), t("Transparent pricing with no hidden charges.", "Báo giá theo lịch trình và loại xe, không phí ẩn.", "숨은 비용 없는 투명한 가격.")],
    ["sun", t("Pay on the last day", "Thanh toán ngày cuối", "마지막 날 결제"), t("Relax first, settle up when the journey ends.", "Tận hưởng trọn vẹn, thanh toán vào ngày cuối hành trình.", "먼저 즐기시고, 여행이 끝나면 결제하세요.")],
  ];
  const fleet: [4 | 7 | 16, string, string][] = [
    [4, "Sedan", t("Couples & business travel", "Cặp đôi & công tác", "커플 & 출장")],
    [7, "SUV / MPV", t("Families & small groups", "Gia đình & nhóm nhỏ", "가족 & 소규모 그룹")],
    [16, "Minivan", t("Groups & events", "Đoàn & sự kiện", "단체 & 행사")],
  ];
  const steps: [string, string][] = [
    [t("Share your plans", "Chia sẻ kế hoạch", "일정 알려주기"), t("Tell us dates, guests and dreams.", "Ngày đi, số khách và điểm muốn ghé.", "날짜, 인원, 하고 싶은 것을 알려주세요.")],
    [t("Receive your quote", "Nhận báo giá", "견적 받기"), t("A personal itinerary and price.", "Lịch trình và giá riêng cho nhóm của quý khách.", "나만을 위한 일정과 가격.")],
    [t("Enjoy, pay last day", "Tận hưởng, trả ngày cuối", "즐기고 마지막 날 결제"), t("No deposit, no hidden fees.", "Không cọc, không phí ẩn.", "선금도, 숨은 비용도 없습니다.")],
  ];
  const stats: [number, string, string][] = [
    [YEARS_EXPERIENCE, "+", t("Years of experience", "Năm kinh nghiệm", "년 이상 경력")],
    [3, "", t("Heritage cities", "Thành phố di sản", "유산 도시")],
    [16, "", t("Seats — up to, private", "Chỗ — xe riêng tối đa", "인승까지 전용 차량")],
    [0, theme === "hanji" ? "원" : " ₫", t("Deposit required", "Tiền đặt cọc", "선금")],
  ];

  return (
    <>
      <HomeHero locale={locale} title={hero} lead={description} contact={contact} settings={settings} images={heroImages} orbit={orbitImages} />

      {/* ---------- tours ---------- */}
      <section className="section tours" id="tours">
        <SectionHead
          eyebrow={t("CURATED EXPERIENCES", "TOUR ĐƯỢC CHỌN NHIỀU", "추천 투어")}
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

      {vi && <TeamBand />}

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

      {/* ---------- signature journey ---------- */}
      {days.length > 0 && (
        <section className="journey" id="itinerary">
          <div className="journey-glow" />
          <div className="section">
            <div className="section-head">
              <div>
                <p className="eyebrow light reveal">SIGNATURE EXPERIENCE</p>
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
              </div>
              <button type="button" className="button reveal" data-book="5-day">
                {t("Customize this tour", "Tùy chỉnh tour này", "이 투어 맞춤 설정")} <Icon name="arrow" />
              </button>
            </div>
            <Journey locale={locale} days={days} />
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

      <TravelServices locale={locale} whatsapp={whatsapp} />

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

      {/* ---------- about ---------- */}
      <section className="section about" id="about">
        <div className="about-img reveal">
          <div className="frame" />
          <div className="about-photo" data-parallax=".06">
            <Image
              src="/images/mr-lam.webp"
              alt={t("Mr. Lam — Da Nang, Hoi An & Hue private driver guide", "Mr. Lam — tài xế riêng kiêm hướng dẫn viên Đà Nẵng, Hội An & Huế", "람 기사님 — 다낭 · 호이안 · 후에 프라이빗 드라이버 가이드")}
              width={900}
              height={900}
              sizes="(max-width: 900px) 92vw, 520px"
            />
          </div>
        </div>
        <div className="about-copy">
          <p className="eyebrow reveal">
            {t(`TEAM LEADER · ${YEARS_EXPERIENCE}+ YEARS`, `TEAM LEADER · ${YEARS_EXPERIENCE}+ NĂM KINH NGHIỆM`, `팀 리더 · 경력 ${YEARS_EXPERIENCE}년+`)}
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
              `Anh Lâm là Team Leader của đội ngũ hướng dẫn viên kiêm lái xe, với hơn ${YEARS_EXPERIENCE} năm kinh nghiệm dẫn khách khắp miền Trung. Anh trực tiếp tư vấn lịch trình, gợi ý điểm dừng chụp ảnh, quán ăn địa phương và khung giờ tham quan phù hợp với từng nhóm.`,
              `베트남 중부에서 나고 자란 람 기사님은 ${YEARS_EXPERIENCE}년 이상 경력의 드라이버 가이드 팀을 이끄는 팀 리더이자, 운전대를 잡은 가이드입니다. 하이번 고개부터 호이안의 등불, 후에 황궁의 문까지 — 사진 명소, 숨은 국숫집, 그리고 인파가 몰리기 전의 한적한 시간을 알고 있습니다.`,
            )}
          </p>
          <p className="reveal">
            {t(
              "Every trip is private and planned around you: no deposit, and you pay on the last day. Follow our Facebook page “Da Nang – Hoi An & Hue Private Driver Guide” to see real journeys with travellers like you.",
              "Mỗi chuyến đi dành riêng cho nhóm của quý khách: báo giá theo lịch trình và loại xe, không yêu cầu đặt cọc, thanh toán vào ngày cuối hành trình. Theo dõi trang Facebook “Da Nang – Hoi An & Hue Private Driver Guide” để xem những hành trình thật cùng du khách.",
              "모든 여행은 프라이빗하게, 오직 당신에게 맞춰 계획됩니다. 선금 없이 마지막 날 결제하세요. 페이스북 페이지 “Da Nang – Hoi An & Hue Private Driver Guide”에서 여행자들과 함께한 진짜 여정을 확인하세요.",
            )}
          </p>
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

      {/* ---------- booking ---------- */}
      <section id="booking" className="booking">
        <div className="booking-inner">
          <div className="booking-intro">
            <p className="eyebrow light reveal">{t("YOUR TRIP STARTS HERE", "HÀNH TRÌNH BẮT ĐẦU TỪ ĐÂY", "여행은 여기서 시작됩니다")}</p>
            <h2 className="reveal">
              {vi ? (
                <>
                  Đặt dịch vụ <em>riêng</em> của bạn
                </>
              ) : ko ? (
                <>
                  <em>프라이빗</em> 예약 요청
                </>
              ) : (
                <>
                  Request your <em>private</em> booking
                </>
              )}
            </h2>
            <p className="reveal">
              {t("Share your plans and receive a personalized quote.", "Quý khách chỉ cần gửi ngày đi, số lượng khách và những điểm muốn ghé để anh Lâm tư vấn lịch trình và báo giá.", "일정을 알려주시면 맞춤 견적을 보내드립니다.")}
            </p>
            <ol className="steps">
              {steps.map(([title, body], i) => (
                <li key={title} className="reveal" style={cssVars({ "--d": `${i * 120}ms` })}>
                  <span>0{i + 1}</span>
                  <div>
                    <b>{title}</b>
                    <small>{body}</small>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <BookingForm locale={locale} minDate={todayInVietnam()} services={services.map((s) => ({ id: s.id, label: s.name }))} />
        </div>
      </section>

      {/* CMS blocks have no Korean column yet: on /ko they show in English. */}
      {content.map((c) => (
        <section key={c.id} className="section content-sec">
          <h2 className="reveal">{pick(locale, c.title, c.titleVi)}</h2>
          <p className="reveal">{pick(locale, c.body, c.bodyVi)}</p>
        </section>
      ))}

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

/* ---------- VI only: the team leader band — the headline selling point ---------- */
function TeamBand() {
  return (
    <section className="team" aria-label="Đội ngũ">
      <div className="team-num reveal">
        {YEARS_EXPERIENCE}
        <sup>+</sup>
      </div>
      <div className="reveal" style={cssVars({ "--d": "120ms" })}>
        <p className="eyebrow">TEAM LEADER · NĂM KINH NGHIỆM</p>
        <h2>
          Đội ngũ <b>hướng dẫn viên kiêm lái xe</b>, dẫn dắt bởi anh Lâm
        </h2>
        <p>
          Một người vừa cầm lái vừa kể chuyện: quý khách không cần thuê riêng tài xế và hướng dẫn viên. Hơn {YEARS_EXPERIENCE} năm đưa khách
          khắp Đà Nẵng, Hội An, Bà Nà Hills và Huế — biết đường, biết giờ, biết những điểm dừng đáng giá.
        </p>
        <div className="team-tags">
          <span>Xe 4 · 7 · 16 chỗ</span>
          <span>Đưa đón sân bay</span>
          <span>Tour trong ngày &amp; 5 ngày</span>
          <span>Lịch trình theo yêu cầu</span>
        </div>
      </div>
      <a className="button reveal" href="#booking" style={cssVars({ "--d": "240ms" })}>
        Nhận tư vấn <Icon name="arrow" />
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
