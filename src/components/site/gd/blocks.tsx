import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Catalog } from "@/lib/catalog";
import { translator, type Locale } from "@/lib/i18n";
import { ADDRESS, contactLinks, href, marketFor } from "@/lib/market";
import { faqItems } from "../faq";
import { Icon } from "../icons";

/** Full-bleed photo banner at the top of inner pages, with breadcrumb. */
export function GdPageHero({
  locale,
  image,
  kicker,
  title,
  lead,
  crumbs,
  tags,
  children,
}: {
  locale: Locale;
  image: string;
  kicker?: string;
  title: ReactNode;
  lead?: ReactNode;
  crumbs?: { label: string; href?: string }[];
  tags?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="gd-phero">
      <div className="gd-phero-bg" aria-hidden="true">
        <Image src={imgPath(image)} alt="" fill priority sizes="100vw" />
      </div>
      <div className="gd-wrap">
        {crumbs && (
          <div className="gd-crumbs" role="navigation" aria-label={translator(locale)("Breadcrumb", "Đường dẫn trang", "현재 위치")}>
            {crumbs.map((c, i) => (
              <span key={i}>{c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</span>
            ))}
          </div>
        )}
        {tags && <div className="gd-phero-tags">{tags}</div>}
        {kicker && <p className="gd-kicker is-light">{kicker}</p>}
        <h1>{title}</h1>
        {lead && <p className="gd-phero-lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

export function GdHead({
  kicker,
  title,
  lead,
  aside,
  center = false,
  light = false,
  id,
}: {
  kicker: string;
  title: ReactNode;
  lead?: ReactNode;
  aside?: ReactNode;
  center?: boolean;
  light?: boolean;
  id?: string;
}) {
  return (
    <div className={`gd-head${center ? " is-center" : ""}`}>
      <div>
        <p className={`gd-kicker${center ? " is-center" : ""}${light ? " is-light" : ""}`}>{kicker}</p>
        <h2 id={id} className={`gd-title${light ? " is-light" : ""}`}>
          {title}
        </h2>
        {lead && <p className={`gd-lead${light ? " is-light" : ""}`}>{lead}</p>}
      </div>
      {aside}
    </div>
  );
}

/** Closing band: photo CTA + three contact cards (hotline, messenger, office). */
export function GdCta({ locale, settings, image = "places/hoi-an-river.jpg" }: { locale: Locale; settings: Catalog["settings"]; image?: string }) {
  const t = translator(locale);
  const links = contactLinks(settings);
  const chat = marketFor(locale).channels.find((c) => c !== "phone") ?? "whatsapp";
  return (
    <>
      <section className="gd-cta">
        <div className="gd-cta-bg" aria-hidden="true">
          <Image src={imgPath(image)} alt="" fill sizes="100vw" />
        </div>
        <div className="gd-wrap">
          <p className="gd-kicker is-center is-light">{t("Ready when you are", "Sẵn sàng khi quý khách cần", "언제든 준비되어 있어요")}</p>
          <h2 className="gd-title is-light">
            {t("Plan your next trip", "Lên kế hoạch cho", "다음 여행을")} <em>{t("with a local", "chuyến đi tiếp theo", "현지인과 함께")}</em>
          </h2>
          <p className="gd-lead is-light" style={{ marginInline: "auto" }}>
            {t(
              "Tell us your dates and group — we reply with a personal plan and price. No deposit, pay on the last day.",
              "Cho chúng tôi biết ngày đi và số người — quý khách sẽ nhận lịch trình và giá riêng. Không cọc, thanh toán ngày cuối.",
              "날짜와 인원만 알려주세요. 맞춤 일정과 견적을 보내드립니다. 선금 없이 마지막 날 결제하세요.",
            )}
          </p>
          <div className="gd-hero-actions">
            <Link className="gd-btn" href={href(locale, "tours")}>
              {t("Browse tours", "Xem tour", "투어 보기")} <Icon name="arrow" />
            </Link>
            <Link className="gd-btn is-ghost" href={href(locale, "consult")}>
              {t("Free consultation", "Liên hệ tư vấn", "무료 상담")}
            </Link>
          </div>
        </div>
      </section>
      <div className="gd-wrap">
        <div className="gd-contacts">
          <a className="gd-contact" href={links.phone}>
            <span className="gd-contact-ico">
              <Icon name="phone" />
            </span>
            <span>
              <small>Hotline</small>
              <b>{settings.phone}</b>
            </span>
          </a>
          <a className="gd-contact" href={links[chat]} target="_blank" rel="noopener">
            <span className="gd-contact-ico">
              <Icon name="chat" />
            </span>
            <span>
              <small>{chat === "zalo" ? "Zalo" : "WhatsApp"}</small>
              <b>{t("Chat with Mr. Lam", "Nhắn anh Lâm", "람 기사님과 채팅")}</b>
            </span>
          </a>
          <a className="gd-contact" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`} target="_blank" rel="noopener">
            <span className="gd-contact-ico">
              <Icon name="pin" />
            </span>
            <span>
              <small>{t("Office", "Văn phòng", "사무실")}</small>
              <b>{ADDRESS}</b>
            </span>
          </a>
        </div>
      </div>
      <div style={{ height: "clamp(60px,7vw,100px)" }} />
    </>
  );
}

export function GdFaq({ locale }: { locale: Locale }) {
  return (
    <div className="gd-faq">
      {faqItems(locale).map(([q, a], i) => (
        <details key={i}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
