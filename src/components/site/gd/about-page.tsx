import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import type { Catalog } from "@/lib/catalog";
import { brandPromises } from "@/lib/brand";
import { getDestination } from "@/lib/destinations";
import type { GalleryPhoto } from "@/lib/gallery";
import { translator, type Locale } from "@/lib/i18n";
import { contactLinks, href, marketFor, YEARS_EXPERIENCE } from "@/lib/market";
import { SERVICE_SLUGS, serviceNav } from "@/lib/service-nav";
import { Icon, type IconName } from "../icons";
import { GdCta } from "./blocks";

const PLACES = ["hoi-an", "ba-na-hills", "hue", "hai-van-pass", "son-tra", "marble-mountains"];
const PROMISE_ICONS: IconName[] = ["shield", "compass", "sun", "wallet"];

/**
 * About us: Mr. Lam's portrait in an arched frame over the sky, the team's motto as a handwritten note,
 * four promises, the roads he knows by heart as postcards, a ribbon of real guest photos, services and the office.
 * Every fact here already appears elsewhere on the site.
 */
export function AboutPageView({ locale, settings, tourCount, gallery }: { locale: Locale; settings: Catalog["settings"]; tourCount: number; gallery: GalleryPhoto[] }) {
  const t = translator(locale);
  const links = contactLinks(settings);
  const chat = marketFor(locale).channels.find((c) => c !== "phone") ?? "whatsapp";
  const chatHref = chat === "whatsapp" ? `${links.whatsapp}?text=${encodeURIComponent(t("Hello Mr. Lam!", "Chào anh Lâm!", "안녕하세요 람 기사님!"))}` : links.zalo;
  const consult = href(locale, "consult");
  const tours = href(locale, "tours");
  const promises = brandPromises(locale);
  const places = PLACES.map((s) => getDestination(s)).filter((d) => d != null);
  const guests = gallery.filter((p) => p.cat === "guests").slice(0, 10);
  const stats: [string, string, string][] = [
    [String(YEARS_EXPERIENCE), "+", t("Years on these roads", "Năm cầm lái", "년 경력")],
    [String(tourCount), "", t("Private journeys", "Hành trình riêng", "프라이빗 여행")],
    ["3", "", t("Cities: Da Nang · Hoi An · Hue", "Thành phố: Đà Nẵng · Hội An · Huế", "도시: 다낭 · 호이안 · 후에")],
    ["0", "₫", t("Deposit required", "Tiền đặt cọc", "선금")],
  ];

  return (
    <div className="gd-page ab-page">
      {/* ---------- hero ---------- */}
      <section className="sv-hero ab-hero">
        <div className="sv-hero-sky" aria-hidden="true">
          <i className="gd-cloud is-a" />
          <i className="gd-cloud is-b" />
        </div>
        <div className="gd-wrap sv-hero-grid ab-hero-grid">
          <div className="ab-hero-copy">
            <nav className="gd-crumbs" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
              <span>
                <Link href={href(locale, "home")}>{t("Home", "Trang chủ", "홈")}</Link>
              </span>
              <span>
                <span aria-current="page">{t("About us", "Về chúng tôi", "회사 소개")}</span>
              </span>
            </nav>
            <p className="gd-thero-script">{t("Hello, I'm Lam", "Xin chào, tôi là Lâm", "안녕하세요, 람입니다")}</p>
            <h1>
              {t("The one at the wheel,", "Người cầm lái,", "운전대를 잡은 사람,")} <em>{t("the one with the stories", "người kể chuyện", "이야기를 들려주는 사람")}</em>
            </h1>
            <p className="sv-kicker">
              <Icon name="compass" /> {t(`Team Leader · ${YEARS_EXPERIENCE}+ years`, `Team Leader · hơn ${YEARS_EXPERIENCE} năm`, `팀 리더 · ${YEARS_EXPERIENCE}년+`)}
            </p>
            <p className="gd-thero-lead">
              {t(
                `Mr. Lam leads a team of English-speaking driver-guides with more than ${YEARS_EXPERIENCE} years of experience across Da Nang, Hoi An and Hue. No need to hire a driver and a guide separately — we drive you safely, share the stories behind each place, suggest authentic food and help with hotels and tickets.`,
                `Anh Lâm là Team Leader của đội ngũ tài xế kiêm hướng dẫn viên giao tiếp tiếng Anh, hơn ${YEARS_EXPERIENCE} năm kinh nghiệm khắp Đà Nẵng, Hội An và Huế. Quý khách không cần thuê riêng tài xế và HDV — chúng tôi vừa lái xe an toàn, vừa kể câu chuyện từng điểm đến, gợi ý quán ăn bản địa và hỗ trợ đặt khách sạn, vé tham quan.`,
                `람 팀장은 다낭, 호이안, 후에에서 ${YEARS_EXPERIENCE}년 이상 경력을 쌓은 영어 소통 드라이버 가이드 팀을 이끌고 있어요. 기사와 가이드를 따로 구할 필요 없이 안전 운전, 현지 이야기, 맛집 추천, 호텔·티켓 지원까지 함께합니다.`,
              )}
            </p>
            <div className="sv-hero-actions">
              <Link className="gd-btn" href={consult}>
                {t("Plan my trip with Lam", "Lên lịch trình cùng anh Lâm", "람 기사님과 일정 짜기")} <Icon name="arrow" />
              </Link>
              <a className="sv-btn-ghost" href={chatHref} target="_blank" rel="noopener">
                {chat === "zalo" ? t("Message on Zalo", "Nhắn Zalo", "Zalo 문의") : t("Message on WhatsApp", "Nhắn WhatsApp", "WhatsApp 문의")}
              </a>
            </div>
          </div>

          <figure className="ab-portrait">
            <svg className="ab-seal" viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <path id="ab-seal-ring" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
              </defs>
              <text>
                <textPath href="#ab-seal-ring">{t("DA NANG · HOI AN · HUE · DA NANG · HOI AN · HUE · ", "ĐÀ NẴNG · HỘI AN · HUẾ · ĐÀ NẴNG · HỘI AN · HUẾ · ", "다낭 · 호이안 · 후에 · 다낭 · 호이안 · 후에 · ")}</textPath>
              </text>
            </svg>
            <span className="ab-seal-core" aria-hidden="true">
              <b>{YEARS_EXPERIENCE}+</b>
              <small>{t("years", "năm", "년")}</small>
            </span>
            <div className="ab-arch">
              <Image src="/images/places/da-nang.jpg" alt="" fill sizes="(max-width: 1020px) 78vw, 440px" loading="eager" />
            </div>
            {/* Mr. Lam cut out of his photo, standing in front of the arch so his head rises above it */}
            <Image
              className="ab-cut"
              src="/images/team/mr-lam-cutout.webp"
              alt={t("Mr. Lam, team leader of Da Nang Private Driver-Guide", "Anh Lâm, trưởng nhóm Da Nang Private Driver-Guide", "Da Nang Private Driver-Guide 팀 리더 람")}
              width={834}
              height={2230}
              sizes="(max-width: 1020px) 34vw, 260px"
              loading="eager"
              fetchPriority="high"
            />
            <figcaption>
              <span className="ab-sign">Lâm</span>
              <small>{t("Team Leader · Da Nang Private Driver-Guide", "Trưởng nhóm · Da Nang Private Driver-Guide", "팀 리더 · Da Nang Private Driver-Guide")}</small>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- motto as a handwritten note ---------- */}
      <section className="gd-sec is-tight">
        <div className="gd-wrap">
          <blockquote className="ab-note">
            <Icon name="chat" />
            <p>{t("Your journey. Your pace. Your experience.", "Hành trình của bạn. Nhịp điệu của bạn. Trải nghiệm của bạn.", "당신의 여정. 당신의 속도. 당신의 경험.")}</p>
            <div className="ab-note-by">
              <span className="ab-sign">Lâm</span>
              <small>{t("and the driver-guide team", "và đội ngũ tài xế kiêm HDV", "그리고 드라이버 가이드 팀")}</small>
            </div>
          </blockquote>
          <dl className="ab-stats">
            {stats.map(([n, suffix, label]) => (
              <div key={label}>
                <dt>
                  {n}
                  {suffix && <sup>{suffix}</sup>}
                </dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- promises ---------- */}
      <section className="gd-sec is-paper">
        <div className="gd-wrap">
          <div className="sv-head">
            <p className="gd-kicker">{t("How we travel", "Cách chúng tôi đồng hành", "우리의 여행 방식")}</p>
            <h2 className="gd-title">
              {t("Four promises,", "Bốn lời hứa,", "네 가지 약속,")} <em>{t("every single trip", "trong mọi chuyến đi", "모든 여행에서")}</em>
            </h2>
          </div>
          <ol className="sv-promises">
            {promises.map(([title, body], i) => (
              <li key={title}>
                <span className="sv-promise-ico">
                  <Icon name={PROMISE_ICONS[i]} />
                </span>
                <small>0{i + 1}</small>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- the roads he knows by heart: postcards ---------- */}
      <section className="gd-sec ab-roads">
        <div className="gd-wrap">
          <div className="sv-head is-row">
            <div>
              <p className="gd-kicker is-light">{t("Roads we know by heart", "Những cung đường thuộc lòng", "눈 감고도 아는 길")}</p>
              <h2 className="gd-title is-light">
                {t("Postcards from", "Bưu thiếp từ", "엽서로 만나는")} <em>{t("the central coast", "miền Trung", "중부 해안")}</em>
              </h2>
            </div>
            <Link className="gd-link is-light" href={tours}>
              {t("All journeys", "Tất cả hành trình", "전체 여정")} <Icon name="arrow" />
            </Link>
          </div>
          <ul className="ab-postcards">
            {places.map((p, i) => (
              <li key={p.slug} className={`is-${i % 3}`}>
                <Link href={`${tours}?dest=${p.slug}`} className="ab-postcard">
                  <span className="ab-postcard-img">
                    <Image src={imgPath(p.image)} alt="" fill sizes="(max-width: 720px) 80vw, 360px" />
                  </span>
                  <span className="ab-stamp" aria-hidden="true">
                    <Icon name="pin" />
                  </span>
                  <b>{p.name[locale]}</b>
                  <small>
                    {p.distance.km > 0
                      ? t(`${p.distance.km} km from Da Nang · about ${p.distance.minutes} min`, `Cách Đà Nẵng ${p.distance.km} km · khoảng ${p.distance.minutes} phút`, `다낭에서 ${p.distance.km}km · 약 ${p.distance.minutes}분`)
                      : p.tagline[locale]}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- guests: a slowly drifting ribbon of real photos ---------- */}
      <section className="gd-sec is-tight ab-guests">
        <div className="gd-wrap">
          <div className="sv-head is-row">
            <div>
              <p className="gd-kicker">{t("On the road with our guests", "Trên đường cùng khách", "고객과 함께한 길")}</p>
              <h2 className="gd-title">
                {t("Real trips,", "Chuyến đi thật,", "진짜 여행,")} <em>{t("real smiles", "nụ cười thật", "진짜 미소")}</em>
              </h2>
            </div>
            <Link className="gd-link" href={href(locale, "gallery")}>
              {t("Open the gallery", "Xem thư viện ảnh", "갤러리 보기")} <Icon name="arrow" />
            </Link>
          </div>
        </div>
        <div className="ab-ribbon" aria-hidden="true">
          <div className="ab-ribbon-track">
            {[...guests, ...guests].map((g, i) => (
              <span key={i} className="ab-ribbon-item" style={{ aspectRatio: `${g.w} / ${g.h}` }}>
                <Image src={g.src} alt="" fill sizes="280px" placeholder={g.blur ? "blur" : "empty"} blurDataURL={g.blur ?? undefined} />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- what we do + office ---------- */}
      <section className="gd-sec is-paper">
        <div className="gd-wrap">
          <div>
            <p className="gd-kicker">{t("What we do", "Chúng tôi làm gì", "우리가 하는 일")}</p>
            <div className="sv-others is-stack">
              {SERVICE_SLUGS.map((slug) => (
                <Link key={slug} className="sv-other" href={href(locale, "services", `/${slug}`)}>
                  <span className="sv-promise-ico">
                    <Icon name={serviceNav[slug].icon} />
                  </span>
                  <span>
                    <b>{serviceNav[slug].name[locale]}</b>
                    <small>{serviceNav[slug].short[locale]}</small>
                  </span>
                  <Icon name="arrow" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <GdCta locale={locale} settings={settings} image="places/da-nang-2.jpg" />
    </div>
  );
}
