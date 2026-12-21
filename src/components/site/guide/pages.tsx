import Link from "next/link";
import { connection } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { getGuideViews, type GuideView } from "@/lib/guides";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { mediaSrc } from "@/lib/media-url";
import { guideJsonLd } from "@/lib/seo";
import { toCardData } from "@/lib/tour-catalog";
import { viewServices } from "@/lib/views";
import { GdCta } from "../gd/blocks";
import { GdTourCard } from "../gd/tour-card";
import { Icon } from "../icons";
import { SiteEffects } from "../site-effects";
import { GuidePhoto } from "./photo";
import { GuideStory } from "./story";

export const guideHeadline = (locale: Locale, g: Pick<GuideView, "name" | "spots">) =>
  translator(locale)(
    `${g.name}: ${g.spots.length} must-see places`,
    `${g.name} có gì nổi bật? ${g.spots.length} địa danh nổi tiếng`,
    `${g.name} 꼭 가봐야 할 명소 ${g.spots.length}곳`,
  );

/** Poster with the destination name printed over it, unless the poster already has it painted in. */
function Poster({ g, sizes, eager, className }: { g: GuideView; sizes: string; eager?: boolean; className: string }) {
  return (
    <div className={`${className}${g.artHasTitle ? " has-art" : ""}`}>
      {g.cover && <GuidePhoto photo={g.cover} sizes={sizes} eager={eager} className="gp-img" />}
      {!g.artHasTitle && (
        <span className="gp-title" aria-hidden="true">
          {g.name}
        </span>
      )}
    </div>
  );
}

/** /destinations — the four posters as an editorial list. */
export async function GuideIndex({ locale }: { locale: Locale }) {
  await connection();
  const [guides, { settings }] = await Promise.all([getGuideViews(locale), getCatalog()]);
  const t = translator(locale);
  return (
    <div className="gd-page gx-page">
      {/* a div, not <header>: site.css has global header{} rules */}
      <div className="gx-head">
        <div className="gd-wrap">
          <div className="gd-crumbs" role="navigation" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
            <span>
              <Link href={href(locale, "home")}>{t("Home", "Trang chủ", "홈")}</Link>
            </span>
            <span>
              <span aria-current="page">{t("Destinations", "Điểm đến", "여행지")}</span>
            </span>
          </div>
          <p className="gd-kicker">{t("Central Vietnam, four ways", "Miền Trung, bốn sắc màu", "베트남 중부의 네 가지 얼굴")}</p>
          <h1 className="gx-h1">
            {t("Where to go in", "Miền Trung có gì", "베트남 중부,")} <em>{t("Central Vietnam", "đẹp?", "어디로 갈까요?")}</em>
          </h1>
          <p className="gd-lead">
            {t(
              "Da Nang, Hoi An, Hue and Quang Binh — each with its own colours and stories. Open a destination and scroll through the places we love to show our guests.",
              "Đà Nẵng, Hội An, Huế và Quảng Bình — mỗi nơi một sắc màu, một câu chuyện. Chọn một điểm đến và cuộn xuống để đi qua những địa danh chúng tôi yêu thích nhất khi đưa khách.",
              "다낭, 호이안, 후에, 꽝빈 — 저마다 다른 색과 이야기를 품고 있어요. 여행지를 열고 스크롤하며 저희가 손님께 즐겨 보여 드리는 명소를 만나 보세요.",
            )}
          </p>
        </div>
      </div>

      <div className="gd-wrap gx-list">
        {guides.map((g, i) => (
          <article key={g.id} className={`gx-item${i % 2 ? " is-flip" : ""}`}>
            <Link href={href(locale, "destinations", `/${g.id}`)} className="gx-media" aria-label={g.name}>
              <Poster g={g} sizes="(min-width: 980px) 60vw, 92vw" eager={i === 0} className="gp" />
            </Link>
            <div className="gx-text">
              <p className="gd-kicker">
                0{i + 1} · {g.distance}
              </p>
              <h2 className="gd-title">
                <Link href={href(locale, "destinations", `/${g.id}`)}>{g.name}</Link>
              </h2>
              <p className="gx-tagline">{g.tagline}</p>
              <p>{g.intro}</p>
              <ol className="gx-spots">
                {g.spots.map((s, n) => (
                  <li key={s.id}>
                    <Link href={`${href(locale, "destinations", `/${g.id}`)}#stop-${n + 1}`}>{s.name}</Link>
                  </li>
                ))}
              </ol>
              <Link className="gd-btn" href={href(locale, "destinations", `/${g.id}`)}>
                {t(`Explore ${g.name}`, `Khám phá ${g.name}`, `${g.name} 둘러보기`)} <Icon name="arrow" />
              </Link>
            </div>
          </article>
        ))}
      </div>
      <GdCta locale={locale} settings={settings} />
      <SiteEffects />
    </div>
  );
}

/** /destinations/{id} — poster hero, intro + stop list, scroll journey, tours, other destinations. */
export async function GuideDetail({ locale, guide, others }: { locale: Locale; guide: GuideView; others: GuideView[] }) {
  await connection();
  const catalog = await getCatalog();
  const t = translator(locale);
  const tours = viewServices(locale, catalog.services.filter((s) => !s.joinTour))
    .map((s) => toCardData(locale, s))
    .filter((c) => c.places.includes(guide.id))
    .slice(0, 3);
  const consult = href(locale, "consult");
  const list = t("Destinations", "Điểm đến", "여행지");
  const credits = [...new Set(guide.spots.map((s) => s.photo?.credit).filter((c): c is string => !!c))];

  return (
    <div className="gd-page gx-page">
      <section className={`gh${guide.artHasTitle ? " is-art" : ""}`} data-reveal-header>
        <Poster g={guide} sizes="100vw" eager className="gp gh-poster" />
        <span className="gh-shade" aria-hidden="true" />
        <div className="gd-wrap gh-text">
          <div className="gd-crumbs" role="navigation" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
            <span>
              <Link href={href(locale, "home")}>{t("Home", "Trang chủ", "홈")}</Link>
            </span>
            <span>
              <Link href={href(locale, "destinations")}>{list}</Link>
            </span>
            <span>
              <span aria-current="page">{guide.name}</span>
            </span>
          </div>
          <p className="gh-kicker">{guide.distance}</p>
          <h1 className="gh-h1">{guideHeadline(locale, guide)}</h1>
          <p className="gh-tagline">{guide.tagline}</p>
          <a className="gh-scroll" href="#journey">
            {t("Start the journey", "Bắt đầu hành trình", "여정 시작하기")} <Icon name="arrow" />
          </a>
        </div>
      </section>

      <section className="gd-sec is-paper gi">
        <div className="gd-wrap gi-grid">
          <div>
            <p className="gd-kicker">{t(`Discover ${guide.name}`, `Khám phá ${guide.name}`, `${guide.name} 알아보기`)}</p>
            <p className="gi-intro">{guide.intro}</p>
            <Link className="gd-link" href={consult}>
              {t("Plan this route with Mr. Lam", "Lên lộ trình cùng anh Lâm", "람 기사님과 코스 짜기")} <Icon name="arrow" />
            </Link>
          </div>
          <nav aria-label={t("Places on this page", "Các địa danh trong bài", "이 페이지의 명소")}>
            <ol className="gi-toc">
              {guide.spots.map((s, i) => (
                <li key={s.id}>
                  <a href={`#stop-${i + 1}`}>
                    <b>{String(i + 1).padStart(2, "0")}</b>
                    <span>{s.name}</span>
                    {s.kicker && <small>{s.kicker}</small>}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </section>

      <section id="journey" aria-label={t(`The ${guide.name} journey`, `Hành trình ${guide.name}`, `${guide.name} 여정`)}>
        <GuideStory locale={locale} spots={guide.spots} />
      </section>

      <section className="gd-sec gend">
        <div className="gd-wrap gend-box">
          <p className="gd-kicker">{t("Your private journey", "Hành trình riêng của bạn", "나만의 프라이빗 여행")}</p>
          <h2 className="gd-title">
            {t("See all of", "Đi trọn", "")} <em>{guide.name}</em> {t("at your own pace", "theo nhịp của bạn", "내 속도로 즐기기")}
          </h2>
          <p className="gd-lead">
            {t(
              "Your own car and English-speaking driver-guide, the stops you choose, no deposit — pay on the last day.",
              "Xe riêng và tài xế kiêm hướng dẫn viên nói tiếng Anh, điểm dừng do bạn chọn, không cần đặt cọc — thanh toán vào ngày cuối.",
              "전용 차량과 영어 가능한 드라이버 가이드, 원하는 명소만 골라서, 선금 없이 마지막 날 결제.",
            )}
          </p>
          <div className="gend-actions">
            <Link className="gd-btn" href={consult}>
              {t("Get a free plan", "Nhận tư vấn miễn phí", "무료 상담 받기")} <Icon name="arrow" />
            </Link>
            <Link className="gd-btn is-outline" href={`${href(locale, "tours")}${tours.length ? `?dest=${guide.id}` : ""}`}>
              {t("Browse tours", "Xem các tour", "투어 보기")}
            </Link>
          </div>
        </div>
      </section>

      {tours.length > 0 && (
        <section className="gd-sec is-paper">
          <div className="gd-wrap">
            <h2 className="gd-title">
              {t("Tours that visit", "Tour đi", "")} <em>{guide.name}</em> {t("", "", "방문 투어")}
            </h2>
            <div className="gd-cards gx-tours">
              {tours.map((tour) => (
                <GdTourCard key={tour.id} locale={locale} tour={tour} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="gd-sec is-navy go-sec">
        {/* this destination's own picture, blurred behind the "keep exploring" cards */}
        {(guide.cover ?? guide.spots.find((s) => s.photo)?.photo) && (
          <div className="go-bg" aria-hidden="true">
            <GuidePhoto photo={(guide.cover ?? guide.spots.find((s) => s.photo)?.photo)!} sizes="60vw" decorative className="go-bg-img" />
          </div>
        )}
        <div className="gd-wrap">
          <p className="gd-kicker is-light">{t("Keep exploring", "Khám phá tiếp", "계속 둘러보기")}</p>
          <div className="go-grid">
            {others.map((o) => (
              <Link key={o.id} href={href(locale, "destinations", `/${o.id}`)} className="go-card">
                <Poster g={o} sizes="(min-width: 900px) 30vw, 92vw" className="gp" />
                <span className="go-text">
                  <b>{o.name}</b>
                  <small>{o.tagline}</small>
                </span>
              </Link>
            ))}
          </div>
          {credits.length > 0 && (
            <p className="go-credits">
              {t("Photo credits", "Nguồn ảnh", "사진 출처")}: {credits.join(" — ")}
            </p>
          )}
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            guideJsonLd(
              locale,
              {
                id: guide.id,
                name: guide.name,
                intro: guide.intro,
                image: guide.cover ? mediaSrc(guide.cover) : null,
                spots: guide.spots.map((s) => ({ name: s.name, body: s.body, image: s.photo ? mediaSrc(s.photo) : null })),
              },
              { home: t("Home", "Trang chủ", "홈"), list },
            ),
          ).replace(/</g, "\\u003c"),
        }}
      />
      <SiteEffects />
    </div>
  );
}
