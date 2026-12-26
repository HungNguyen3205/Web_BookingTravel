import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { todayInVietnam } from "@/lib/booking";
import { getCatalog } from "@/lib/catalog";
import { getDestination } from "@/lib/destinations";
import { getAboutCollage } from "@/lib/about-photos";
import { getGuideViews, type GuideView } from "@/lib/guides";
import { getPosts, viewPost } from "@/lib/posts";
import { getVideos } from "@/lib/video-data";
import type { MediaRef } from "@/lib/media-url";
import { pick, translator, type Locale } from "@/lib/i18n";
import { contactLinks, href, YEARS_EXPERIENCE } from "@/lib/market";
import { brandPromises } from "@/lib/brand";
import { agencyJsonLd } from "@/lib/seo";
import { categoryLabels, joinLabel, toCardData } from "@/lib/tour-catalog";
import { viewHero, viewServices } from "@/lib/views";
import { AutoTranslate } from "./auto-translate";
import { MorePosts } from "./more-posts";
import { PostCard } from "./post-card";
import { GdCta, GdHead } from "./gd/blocks";
import { ConsultWizard } from "./gd/consult-wizard";
import { GdTourCard } from "./gd/tour-card";
import { TourRail } from "./gd/tour-rail";
import { VideoReel } from "./video-reel";
import { Icon, type IconName } from "./icons";
import { GuidePhoto } from "./guide/photo";
import { GuideCinema } from "./guide/cinema";
import { SiteEffects } from "./site-effects";

/** Destination tiles: tour filter slug → a stop photo from the guides (guide id, stop index). */
const PLACE_PHOTOS: [string, string, number][] = [
  ["da-nang", "da-nang", 4],
  ["hoi-an", "hoi-an", 2],
  ["ba-na-hills", "da-nang", 0],
  ["hue", "hue", 0],
  ["hai-van-pass", "da-nang", 6],
  ["son-tra", "da-nang", 2],
];
/** "Moments along the road" mosaic: (guide id, stop index); captions are the stop names. */
const MOSAIC: [string, number][] = [
  ["hoi-an", 2],
  ["da-nang", 0],
  ["hue", 0],
  ["da-nang", 6],
  ["da-nang", 3],
  ["hoi-an", 5],
  ["quang-binh", 1],
  ["hue", 4],
];
const stopPhoto = (guides: GuideView[], id: string, index: number) => {
  const spot = guides.find((g) => g.id === id)?.spots[index];
  return spot?.photo ? { photo: spot.photo, name: spot.name } : null;
};

/** Home — full-screen cinematic poster hero, intro, about, featured tours, destinations, services, why us, gallery, consult, CTA. */
/** posts shown before “Xem thêm” (two rows on a computer) */
const HOME_POSTS = 6;

export async function Home({ locale }: { locale: Locale }) {
  await connection(); // request-time: fresh "today" for the date picker, catalog from the memory cache
  const [catalog, guides, videos, postRows] = await Promise.all([getCatalog(), getGuideViews(locale), getVideos(), getPosts()]);
  const posts = postRows.map((p) => viewPost(locale, p));
  const { settings, content } = catalog;
  const t = translator(locale);
  const services = viewServices(locale, catalog.services);
  const all = services.map((s) => toCardData(locale, s));
  // tours sold as join-in daily tours live only on the Tour ghép page (owner, 2026-12-21); the rows below are private tours
  const cards = all.filter((c) => !c.joinTour);
  // Multi-day journeys first, longest to shortest (6D5N → 2D1N), then the day tours in catalog order.
  const longestFirst = (list: typeof cards) =>
    list
      .map((c, i) => ({ c, i, d: (c.days ?? 0) > 1 ? (c.days ?? 0) : 0 }))
      .sort((a, b) => b.d - a.d || a.i - b.i)
      .map(({ c }) => c);
  // Three rows (owner, 2026-12-09): best sellers on top (only the first 2 starred tours, in admin order), then
  // multi-day journeys and day tours, each scrolling sideways.
  const rails = [
    { key: "best", list: cards.filter((c) => c.featured).slice(0, 2), title: t("Best sellers", "Tour bán chạy", "베스트셀러"), query: "?cat=best" },
    { key: "multi", list: longestFirst(cards.filter((c) => c.category === "multi")), title: t("Multi-day journeys", "Tour theo ngày đêm", "숙박 투어"), query: "?cat=multi" },
    { key: "day", list: cards.filter((c) => c.category === "day" && c.id !== "custom"), title: t("Day tours", "Tour trong ngày", "데이 투어"), query: "?cat=day" },
    // owner, 2026-12-21: tours a guest can also join as a shared daily tour (tour ghép)
    { key: "join", list: all.filter((c) => c.joinTour), title: `${joinLabel[locale]} · ${t("daily, from 1 guest", "hằng ngày, từ 1 khách", "매일, 1인부터")}`, query: "", to: href(locale, "joinTours") },
  ].filter((r) => r.list.length > 0);
  const { hero, description } = viewHero(locale, settings);
  const links = contactLinks(settings);
  const tours = href(locale, "tours");
  const consult = href(locale, "consult");
  const has = (id: string) => services.some((s) => s.id === id);

  const stats: [string, string, string][] = [
    [String(YEARS_EXPERIENCE), "+", t("Years of experience", "Năm kinh nghiệm", "년 경력")],
    [String(services.filter((s) => s.type === "tour" && !s.joinTour).length), "", t("Private journeys", "Hành trình riêng", "프라이빗 여행")],
    ["16", "", t("Seats — up to", "Chỗ — xe tối đa", "인승까지")],
    ["0", "₫", t("Deposit required", "Tiền đặt cọc", "선금")],
  ];

  const tiles: { icon: IconName; title: string; body: string; to: string }[] = [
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
      to: href(locale, "services", "/tickets-hotels"),
    },
    {
      icon: "sun",
      title: t("Tailor-made trips", "Tour theo yêu cầu", "맞춤 여행"),
      body: t("Tell us what you love — we build the route, stops and timing around you.", "Cho chúng tôi biết quý khách thích gì — lộ trình, điểm dừng và giờ giấc theo ý quý khách.", "좋아하는 것을 알려주세요. 코스와 시간을 맞춰 드려요."),
      to: has("custom") ? href(locale, "tours", "/custom") : consult,
    },
  ];

  const promises = brandPromises(locale);

  const places = PLACE_PHOTOS.flatMap(([slug, guide, index]) => {
    const place = getDestination(slug);
    const shot = stopPhoto(guides, guide, index);
    return place && shot ? [{ ...place, photo: shot.photo }] : [];
  });
  const mosaic = MOSAIC.map(([guide, index]) => stopPhoto(guides, guide, index)).filter((m): m is { photo: MediaRef; name: string } => m != null);
  const aboutSmall = stopPhoto(guides, "hoi-an", 0);
  const collage = await getAboutCollage(locale, t("Mr. Lam with guests in Da Nang", "Anh Lâm cùng du khách tại Đà Nẵng", "다낭에서 손님들과 함께한 람 팀장"));
  const placesBg = stopPhoto(guides, "da-nang", 4);

  return (
    <div className="gd-page">
      <GuideCinema
        locale={locale}
        consult={consult}
        items={guides.map((g) => ({
          id: g.id,
          name: g.name,
          tagline: g.tagline,
          distance: g.distance,
          cover: g.cover,
          coverMobile: g.coverMobile,
          coverBlur: g.coverBlur,
          artHasTitle: g.artHasTitle,
          spots: g.spots.map((sp) => sp.name),
          to: href(locale, "destinations", `/${g.id}`),
        }))}
      />
      <section className="gs-intro" id="intro">
        <div className="gd-wrap">
          <p className="gd-kicker">{t("Private driver-guide · Central Vietnam", "Tài xế riêng kiêm hướng dẫn viên · Miền Trung", "프라이빗 드라이버 가이드 · 베트남 중부")}</p>
          <h1 className="gs-h1">{hero}</h1>
          <p className="gd-lead">{description}</p>
          <div className="gs-intro-actions">
            <Link className="gd-btn" href={href(locale, "destinations")}>
              {t("Discover the destinations", "Khám phá các điểm đến", "여행지 둘러보기")} <Icon name="arrow" />
            </Link>
            <Link className="gd-btn is-outline" href={consult}>
              {t("Plan my trip", "Lên lịch trình miễn phí", "무료 일정 상담")}
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- about ---------- */}
      <section className="gd-sec" id="about">
        <div className="gd-wrap">
          <div className="gd-about">
            {collage ? (
              <div className="gd-about-collage">
                <div className="is-tall">
                  <GuidePhoto photo={collage.tall} sizes="(max-width: 1020px) 42vw, 270px" className="gd-fill" />
                </div>
                {collage.small.map((p, i) => (
                  <div key={i}>
                    <GuidePhoto photo={p} sizes="(max-width: 1020px) 54vw, 340px" className="gd-fill" />
                  </div>
                ))}
                <div className="is-big">
                  <GuidePhoto photo={collage.big} sizes="(max-width: 1020px) 92vw, 610px" className="gd-fill" />
                </div>
                <span className="gd-about-badge">
                  <b>{YEARS_EXPERIENCE}+</b>
                  <span>{t("Years on these roads", "Năm kinh nghiệm", "년 경력")}</span>
                </span>
              </div>
            ) : (
              <div className="gd-about-media">
                <div className="gd-img-a">
                  <Image
                    src="/images/team/mr-lam-airport.webp"
                    alt={t("Mr. Lam, team leader of Da Nang Driver-Guide", "Anh Lâm, Team Leader Da Nang Driver-Guide", "다낭 드라이버 가이드 팀장 람")}
                    fill
                    sizes="(max-width: 1020px) 80vw, 480px"
                    style={{ objectFit: "cover", objectPosition: "center 30%" }}
                  />
                </div>
                <div className="gd-img-b">
                  {aboutSmall ? (
                    <GuidePhoto photo={aboutSmall.photo} sizes="(max-width: 1020px) 40vw, 260px" className="gd-fill" />
                  ) : (
                    <Image src="/images/places/hoi-an-2.jpg" alt={t("Hoi An Ancient Town", "Phố cổ Hội An", "호이안 올드타운")} fill sizes="(max-width: 1020px) 40vw, 260px" />
                  )}
                </div>
                <span className="gd-about-badge">
                  <b>{YEARS_EXPERIENCE}+</b>
                  <span>{t("Years on these roads", "Năm kinh nghiệm", "년 경력")}</span>
                </span>
              </div>
            )}
            <div>
              <p className="gd-kicker">{t("About Da Nang Private Driver-Guide", "Về Da Nang Private Driver-Guide", "Da Nang Private Driver-Guide 소개")}</p>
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
          {rails.map((r) => (
            <TourRail
              locale={locale}
              key={r.key}
              variant={r.key === "best" ? "best" : undefined}
              title={r.title}
              count={r.list.length}
              more={{ href: "to" in r && r.to ? r.to : tours + r.query, label: t("See all", "Xem tất cả", "전체 보기") }}
              prev={t("Previous", "Trước", "이전")}
              next={t("Next", "Tiếp", "다음")}
            >
              {r.list.map((tour) => (
                <GdTourCard key={tour.id} locale={locale} tour={tour} />
              ))}
            </TourRail>
          ))}
        </div>
      </section>

      {/* ---------- videos ---------- */}
      {videos.length > 0 && (
        <section className="video-sec" id="videos">
          <div className="section">
            <VideoReel locale={locale} videos={videos} />
          </div>
        </section>
      )}

      {/* ---------- destinations ---------- */}
      <section className="gd-places">
        <div className="gd-places-bg" aria-hidden="true">
          {placesBg ? <GuidePhoto photo={placesBg.photo} sizes="100vw" className="gd-fill" decorative /> : <Image src="/images/places/da-nang.jpg" alt="" fill sizes="100vw" />}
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
                <GuidePhoto photo={p.photo} sizes="(max-width: 720px) 46vw, (max-width: 1180px) 30vw, 200px" className="gd-fill" decorative />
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
            {mosaic.map((m) => (
              <figure key={m.photo.id}>
                <GuidePhoto photo={m.photo} sizes="(max-width: 720px) 46vw, 30vw" className="gd-fill" />
                <figcaption>{m.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- every blog post ---------- */}
      {posts.length > 0 && (
        <section className="gd-sec" id="blog">
          <div className="gd-wrap">
            <GdHead
              kicker={t("Travel journal", "Nhật ký hành trình", "여행 저널")}
              title={
                <>
                  {t("All our", "Tất cả", "모든")} <em>{t("stories & tips", "bài viết", "이야기와 팁")}</em>
                </>
              }
              aside={
                <Link className="gd-link" href={href(locale, "blog")}>
                  {t("Open the blog", "Vào trang blog", "블로그 보기")} <Icon name="arrow" />
                </Link>
              }
            />
            <AutoTranslate source="en" target={locale}>
              <div className="gb-grid">
                {posts.slice(0, HOME_POSTS).map((p) => (
                  <PostCard key={p.slug} post={p} locale={locale} />
                ))}
              </div>
              {posts.length > HOME_POSTS && (
                <MorePosts label={t(`Show ${posts.length - HOME_POSTS} more posts`, `Xem thêm ${posts.length - HOME_POSTS} bài viết`, `글 ${posts.length - HOME_POSTS}개 더 보기`)}>
                  {posts.slice(HOME_POSTS).map((p) => (
                    <PostCard key={p.slug} post={p} locale={locale} />
                  ))}
                </MorePosts>
              )}
            </AutoTranslate>
          </div>
        </section>
      )}

      {/* ---------- free consultation ---------- */}
      <section className="cw-sec" id="booking">
        <div className="gd-wrap">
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
