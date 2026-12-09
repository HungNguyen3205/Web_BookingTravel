import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { todayInVietnam } from "@/lib/booking";
import type { Catalog } from "@/lib/catalog";
import { translator, type Locale } from "@/lib/i18n";
import { contactLinks, marketFor, section } from "@/lib/market";
import { viewServices } from "@/lib/views";
import { BookingForm } from "./booking-form";
import { cssVars } from "./hero-art";
import { Icon } from "./icons";
import { SiteEffects } from "./site-effects";

/** Theme ornament between sections: gold rule (EN), roof tiles (VI), 색동 stripes (KO). Pure CSS. */
export const Motif = ({ className = "" }: { className?: string }) => <div className={`motif ${className}`} aria-hidden="true" />;

/** Banner at the top of every inner page. Styled per theme in CSS. */
export function PageHero({
  eyebrow,
  title,
  lead,
  image,
  crumbs,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  image?: string;
  crumbs?: { label: string; href?: string }[];
  children?: ReactNode;
}) {
  return (
    <section className={`page-hero${image ? " has-image" : ""}`}>
      {image && (
        <div className="page-hero-media" aria-hidden="true" data-parallax=".08">
          <Image src={imgPath(image)} alt="" fill priority sizes="100vw" />
        </div>
      )}
      <div className="page-hero-art" aria-hidden="true" />
      <div className="page-hero-inner">
        {crumbs && (
          <nav className="crumbs fade-up" aria-label="Breadcrumb" style={cssVars({ "--d": ".1s" })}>
            {crumbs.map((c, i) => (
              <span key={i}>
                {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        <p className="eyebrow light fade-up" style={cssVars({ "--d": ".2s" })}>
          <span className="line" />
          {eyebrow}
        </p>
        <h1 className="fade-up" style={cssVars({ "--d": ".35s" })}>
          {title}
        </h1>
        {lead && (
          <p className="lead fade-up" style={cssVars({ "--d": ".5s" })}>
            {lead}
          </p>
        )}
        {children && (
          <div className="fade-up" style={cssVars({ "--d": ".65s" })}>
            {children}
          </div>
        )}
      </div>
      <Motif className="motif-edge" />
      {/* page motion starts only after this page has hydrated */}
      <SiteEffects />
    </section>
  );
}

export function SectionHead({ eyebrow, title, aside }: { eyebrow: string; title: ReactNode; aside?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <p className="eyebrow reveal">{eyebrow}</p>
        <h2 className="reveal">{title}</h2>
      </div>
      {aside && <div className="section-aside reveal">{aside}</div>}
    </div>
  );
}

/** "Plan your trip" band closing most pages. */
export function CtaBand({ locale, settings }: { locale: Locale; settings: Catalog["settings"] }) {
  const t = translator(locale);
  const links = contactLinks(settings);
  const primary = marketFor(locale).channels[0];
  return (
    <section className="cta-band">
      <div className="cta-band-art" aria-hidden="true" />
      <div className="cta-band-inner">
        <div>
          <p className="eyebrow light reveal">{t("READY WHEN YOU ARE", "SẴN SÀNG KHI BẠN CẦN", "언제든 준비되어 있어요")}</p>
          <h2 className="reveal">
            {t("Let's plan your Central Vietnam days", "Cùng lên lịch trình miền Trung của bạn", "베트남 중부 여행, 함께 계획해요")}
          </h2>
          <p className="reveal">
            {t(
              "Tell us your dates and group — we reply with a personal plan and price. No deposit, pay on the last day.",
              "Cho chúng tôi biết ngày đi và số người — bạn sẽ nhận lịch trình và giá riêng. Không cọc, thanh toán ngày cuối.",
              "날짜와 인원만 알려주세요. 맞춤 일정과 견적을 보내드립니다. 선금 없이 마지막 날 결제하세요.",
            )}
          </p>
        </div>
        <div className="cta-band-actions reveal">
          <Link className="button glow" href={section(locale, "booking")}>
            {t("Get my quote", "Nhận báo giá", "견적 받기")} <Icon name="arrow" />
          </Link>
          <a className="ghost" href={links[primary]} target={primary === "phone" ? undefined : "_blank"} rel="noopener">
            <span className="pulse" />
            {primary === "zalo"
              ? t("Message on Zalo", "Nhắn Zalo ngay", "Zalo로 문의")
              : primary === "phone"
                ? t("Call now", "Gọi ngay", "전화하기")
                : t("Chat on WhatsApp", "Chat WhatsApp", "WhatsApp으로 문의")}
          </a>
        </div>
      </div>
    </section>
  );
}

/** Booking form inside its dark panel, with the 3 steps. Used on the contact page and tour pages. */
export function BookingPanel({
  locale,
  catalog,
  service,
  vehicle,
  compact = false,
}: {
  locale: Locale;
  catalog: Catalog;
  service?: string;
  vehicle?: string;
  compact?: boolean;
}) {
  const t = translator(locale);
  const steps: [string, string][] = [
    [t("Share your plans", "Chia sẻ kế hoạch", "일정 알려주기"), t("Dates, guests and wishes.", "Ngày đi, số khách và mong muốn.", "날짜, 인원, 하고 싶은 것.")],
    [t("Receive your quote", "Nhận báo giá", "견적 받기"), t("A personal itinerary and price.", "Lịch trình và giá riêng cho bạn.", "나만을 위한 일정과 가격.")],
    [t("Enjoy, pay last day", "Tận hưởng, trả ngày cuối", "즐기고 마지막 날 결제"), t("No deposit, no hidden fees.", "Không cọc, không phí ẩn.", "선금도, 숨은 비용도 없어요.")],
  ];
  return (
    <section id="booking" className={`booking${compact ? " compact" : ""}`}>
      <div className="booking-inner">
        <div className="booking-intro">
          <p className="eyebrow light reveal">{t("YOUR TRIP STARTS HERE", "HÀNH TRÌNH BẮT ĐẦU TỪ ĐÂY", "여행은 여기서 시작돼요")}</p>
          <h2 className="reveal">
            {locale === "vi" ? (
              <>
                Đặt chuyến đi <em>riêng</em> của bạn
              </>
            ) : locale === "ko" ? (
              <>
                <em>프라이빗</em> 여행 예약 문의
              </>
            ) : (
              <>
                Request your <em>private</em> trip
              </>
            )}
          </h2>
          <p className="reveal">
            {t(
              "Fill in what you know — even rough plans are fine. We reply on WhatsApp, Zalo or email.",
              "Điền những gì bạn đã biết — kế hoạch sơ bộ cũng được. Chúng tôi trả lời qua Zalo, WhatsApp hoặc email.",
              "아는 만큼만 적어주세요. 대략적인 계획도 괜찮아요. WhatsApp 또는 이메일로 답변드립니다 (한국어로 적으셔도 됩니다).",
            )}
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
        <BookingForm
          locale={locale}
          minDate={todayInVietnam()}
          initialService={service}
          initialVehicle={vehicle}
          services={viewServices(locale, catalog.services).map((s) => ({ id: s.id, label: s.name }))}
        />
      </div>
    </section>
  );
}
