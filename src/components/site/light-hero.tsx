import Image from "next/image";
import { translator, type Locale } from "@/lib/i18n";
import { href, YEARS_EXPERIENCE } from "@/lib/market";
import { Icon } from "./icons";
import { PlannerPrompt } from "./planner-prompt";

export function LightHero({ locale, title, lead }: { locale: Locale; title: string; lead: string }) {
  const t = translator(locale);
  const words = title.trim().split(/\s+/);
  const splitAt = words.length > 3 ? -2 : -1;
  const mainTitle = words.slice(0, splitAt).join(" ");
  const accentTitle = words.slice(splitAt).join(" ");

  const monumentTitle = locale === "vi" ? "Đà Nẵng" : "Da Nang";
  const scriptWhisper = t(
    "Your journey, your pace",
    "Hành trình theo nhịp riêng",
    "당신만의 프라이빗 여정",
  );

  // The artwork carries the "Đà Nẵng" lettering and the stone hand. It is drawn at its own 2880×1726 ratio (never cropped
  // sideways), so the lettering stays whole; the lockup below is an empty spacer that starts the content under the lettering.
  return (
    <section className="hero light-tour-hero" id="hero">
      <div className="light-hero-landscape">
        <Image
          src="/images/places/da-nang-hero-v2.webp"
          alt={t(
            `${monumentTitle}: the Golden Bridge held by stone hands at Ba Na Hills`,
            `${monumentTitle}: Cầu Vàng trên đôi bàn tay đá ở Bà Nà Hills`,
            "다낭: 바나힐 돌 손 위의 골든브릿지",
          )}
          fill
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <div className="hero-atmosphere" aria-hidden="true" />

      {/* Side notes in the open sky either side of the lettering (wide screens only). */}
      <div className="hero-aside hero-aside-left">
        <span className="hero-aside-kicker">
          <Icon name="pin" /> {t("BA NA HILLS", "BÀ NÀ HILLS", "바나힐")}
        </span>
        <span className="hero-aside-line">
          {t("A walk", "Dạo bước giữa", "구름 사이를")}
          <br />
          {t("above the clouds", "tầng mây", "거닐다")}
        </span>
      </div>
      <div className="hero-aside hero-aside-right">
        <span className="hero-aside-kicker">
          {t("PRIVATE JOURNEY", "HÀNH TRÌNH RIÊNG", "프라이빗 여정")} <Icon name="compass" />
        </span>
        <span className="hero-aside-line">
          {t("Travel at", "Đi theo nhịp", "당신의 속도로")}
          <br />
          {t("your own pace", "của bạn", "떠나는 여행")}
        </span>
      </div>

      <div className="light-hero-stage">
        <div className="light-hero-center">
          {/* Spacer for the lettering in the artwork; the page's <h1> is the sentence below it. */}
          <div className="hero-monument-lockup" aria-hidden="true" />
          <span className="hero-monument-script">{scriptWhisper}</span>
          <svg className="hero-swash" viewBox="0 0 420 26" aria-hidden="true" focusable="false">
            <path d="M6 17c38-9 70-11 104-4 30 6 52 9 84 2 18-4 26-11 18-12-9-1-12 9 2 13 34 9 96-6 200-1" />
          </svg>

          <h1>
            {mainTitle} <em>{accentTitle}</em>
          </h1>
          <p className="light-hero-lead">{lead}</p>

          <PlannerPrompt locale={locale} />

          <div className="light-hero-actions">
            <a className="button hero-btn-gold" href="#booking">
              {t("Design my private tour", "Thiết kế tour riêng", "맞춤 투어 만들기")} <Icon name="arrow" />
            </a>
            <a className="hero-btn-glass" href="#tours">
              {t("Explore signature tours", "Khám phá các tour nổi bật", "인기 투어 둘러보기")} <Icon name="arrow" />
            </a>
          </div>

          <div className="light-hero-trust">
            <span>
              <b>{YEARS_EXPERIENCE}+</b>{" "}
              {t("years local experience", "năm kinh nghiệm địa phương", "년 이상 현지 경력")}
            </span>
            <i className="trust-dot" aria-hidden="true" />
            <span>
              <Icon name="shield" />{" "}
              {t("English-speaking driver-guide", "Tài xế kiêm HDV riêng", "영어 소통 드라이버 가이드")}
            </span>
            <i className="trust-dot" aria-hidden="true" />
            <span>
              <Icon name="wallet" />{" "}
              {t("No deposit · Pay on last day", "Không đặt cọc · Thanh toán ngày cuối", "선금 없음 · 마지막 날 결제")}
            </span>
          </div>
        </div>

        <div className="hero-service-links">
          {[
            [
              "01",
              "tours",
              t("Private tailor-made tours", "Tour thiết kế riêng", "프라이빗 맞춤 투어"),
              t("Flexible pace, zero forced shopping", "Lịch trình linh hoạt, không ép mua sắm", "유연한 일정, 쇼핑 강요 없음"),
              "sun",
            ],
            [
              "02",
              "transfer",
              t("Private 4 · 7 · 16-seat cars", "Xe riêng & đưa đón", "전용 차량 & 공항 픽업"),
              t("Modern A/C vehicles sized to your group", "Xe đời mới phù hợp số khách & hành lý", "인원·수하물 맞춤 최신 전용 차량"),
              "shield",
            ],
            [
              "03",
              "services",
              t("Full travel companion", "Dịch vụ đồng hành", "여행 지원 서비스"),
              t("English-speaking guide, tickets & hotels", "HDV tiếng Anh, vé tham quan & lưu trú", "영어 가이드, 티켓 & 숙소 지원"),
              "chat",
            ],
          ].map(([number, target, label, description, icon]) => (
            <a className="hero-service-link" href={target === "transfer" ? `${href(locale, "tours")}?cat=transfer` : `#${target}`} key={target}>
              <span className="service-number">{number}</span>
              <div>
                <strong>{label}</strong>
                <small>{description}</small>
              </div>
              <span className="service-ico-wrap" aria-hidden="true">
                <Icon name={icon as "sun" | "shield" | "chat"} />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
