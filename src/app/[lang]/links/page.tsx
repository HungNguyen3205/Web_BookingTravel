import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Icon, WhatsAppIcon } from "@/components/site/icons";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { BRAND, isLocale, locales, translator, type Locale } from "@/lib/i18n";
import { contactLinks, FACEBOOK_URL, href, marketFor, section, type Channel } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";
import { viewServices } from "@/lib/views";

export async function generateMetadata({ params }: PageProps<"/[lang]/links">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/links",
    `${BRAND} · ${t("Links", "Liên kết", "링크")}`,
    t("Chat, book and watch — every way to reach Mr. Lam.", "Nhắn tin, đặt xe, xem video — mọi cách liên hệ Mr. Lam.", "문의 · 예약 · 영상 — 람 기사님께 연락하는 모든 방법."),
    "mr-lam.webp",
  );
}

export default function Page({ params }: PageProps<"/[lang]/links">) {
  return (
    <Suspense fallback={<div className="bio" />}>
      <Links params={params} />
    </Suspense>
  );
}

/** Link-in-bio page for the Facebook / TikTok / Instagram profiles. */
async function Links({ params }: Pick<PageProps<"/[lang]/links">, "params">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  await connection();
  const catalog = await getCatalog();
  const { settings } = catalog;
  const t = translator(locale);
  const links = contactLinks(settings);
  const contact = settings.contact ?? "Mr. Lam";
  const featured = viewServices(locale, catalog.services)
    .filter((s) => s.type === "tour" && !s.joinTour)
    .slice(0, 4);
  const channel: Record<Channel, string> = {
    whatsapp: `WhatsApp · ${settings.phone}`,
    zalo: `Zalo · ${contact}`,
    phone: t(`Call ${settings.phone}`, `Gọi ${settings.phone}`, `전화 ${settings.phone}`),
  };

  return (
    <main id="main" className="bare bio">
      <div className="bio-bg" aria-hidden="true">
        <Image src="/images/places/hoi-an.jpg" alt="" fill priority sizes="100vw" />
      </div>
      <div className="bio-card">
        <div className="bio-langs">
          {locales.map((l) => (
            <Link key={l} href={`/${l}/links`} className={l === locale ? "active" : undefined} hrefLang={l}>
              {l.toUpperCase()}
            </Link>
          ))}
        </div>
        <div className="bio-avatar">
          <Image src="/images/mr-lam.webp" alt={contact} width={240} height={240} priority />
        </div>
        <h1>
          Da Nang <span>Private Driver-Guide</span>
        </h1>
        <p className="bio-sub">
          {contact} · {t("Private driver guide", "Tài xế riêng kiêm HDV", "프라이빗 드라이버 가이드")}
          <br />
          {t("Da Nang · Hoi An · Hue", "Đà Nẵng · Hội An · Huế", "다낭 · 호이안 · 후에")}
        </p>
        <p className="bio-tags">{t("No deposit · Pay on the last day · Private only", "Không cọc · Trả ngày cuối · Đi riêng", "선금 없음 · 마지막 날 결제 · 단독 투어")}</p>

        <div className="bio-links">
          {marketFor(locale).channels.map((c, i) => (
            <a key={c} className={`bio-link${i === 0 ? " primary" : ""} ch-${c}`} href={links[c]} target={c === "phone" ? undefined : "_blank"} rel="noopener">
              {c === "whatsapp" ? <WhatsAppIcon /> : c === "zalo" ? <b className="zalo-mark">Zalo</b> : <Icon name="chat" />}
              <span>{channel[c]}</span>
            </a>
          ))}
          <Link className="bio-link" href={section(locale, "booking")}>
            <Icon name="arrow" />
            <span>{t("Book a private trip", "Đặt chuyến đi riêng", "프라이빗 여행 예약하기")}</span>
          </Link>
          <Link className="bio-link" href={href(locale, "videos")}>
            <Icon name="sun" />
            <span>{t("Watch our trip videos", "Xem video chuyến đi", "여행 영상 보기")}</span>
          </Link>
          <a className="bio-link" href={FACEBOOK_URL} target="_blank" rel="noopener">
            <Icon name="shield" />
            <span>Facebook · Private Driver Guide</span>
          </a>
          <Link className="bio-link" href={href(locale, "home")}>
            <Icon name="arrow" />
            <span>{t("Visit our website", "Vào website", "웹사이트 방문")}</span>
          </Link>
        </div>

        <p className="bio-h">{t("Popular trips", "Tour được đặt nhiều", "인기 투어")}</p>
        <div className="bio-tours">
          {featured.map((s) => (
            <Link key={s.id} href={href(locale, "tours", `/${s.id}`)} className="bio-tour">
              <span className="bio-thumb">
                <Image src={imgPath(s.image)} alt="" fill sizes="80px" />
              </span>
              <span>
                <b>{s.name}</b>
                <small>{s.duration}</small>
              </span>
              <Icon name="arrow" />
            </Link>
          ))}
        </div>
        <p className="bio-foot">© {new Date().getFullYear()} {BRAND}</p>
      </div>
      <SiteEffects />
    </main>
  );
}
