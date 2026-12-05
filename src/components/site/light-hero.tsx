import Image from "next/image";
import { translator, type Locale } from "@/lib/i18n";
import { YEARS_EXPERIENCE } from "@/lib/market";
import { Icon } from "./icons";
import { PlannerPrompt } from "./planner-prompt";

export function LightHero({ locale, title, lead }: { locale: Locale; title: string; lead: string }) {
  const t = translator(locale);
  const words = title.trim().split(/\s+/);
  const splitAt = words.length > 3 ? -2 : -1;
  const mainTitle = words.slice(0, splitAt).join(" ");
  const accentTitle = words.slice(splitAt).join(" ");

  const scriptWhisper = t(
    "Your Journey, Your Pace",
    "Hành trình theo nhịp riêng",
    "당신만의 프라이빗 여정",
  );

  return (
    <section className="hero light-tour-hero" id="hero">
      <div className="light-hero-landscape">
        <Image
          src="/images/places/ba-na-hills-2.jpg"
          alt={t(
            "Golden Bridge at Ba Na Hills above the clouds in Da Nang",
            "Cầu Vàng trên đỉnh Bà Nà Hills giữa biển mây Đà Nẵng",
            "구름 위의 다낭 바나힐 골든브릿지",
          )}
          fill
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <div className="hero-atmosphere" aria-hidden="true" />
      <span className="hero-watermark" aria-hidden="true">DA NANG</span>

      <div className="light-hero-stage">
        <div className="light-hero-center">
          <p className="hero-kicker">
            <span>PREMIUM &amp; TAILOR-MADE</span>
            <i aria-hidden="true" />
            <span>DA NANG · HOI AN · HUE</span>
          </p>
          <p className="hero-script">
            {scriptWhisper}
          </p>
          <h1>
            {mainTitle} <em>{accentTitle}</em>
          </h1>
          <p className="light-hero-lead">{lead}</p>

          <PlannerPrompt locale={locale} />

          <div className="light-hero-actions">
            <a className="button hero-btn-gold" href="#booking">
              {t("Design my private tour", "Thiết kế tour riêng", "맞춤 투어 만들기")} <Icon name="arrow" />
            </a>
            <a className="hero-btn-glass" href="#best-selling">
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
              "fleet",
              t("Private 4 · 7 · 16-seat cars", "Xe riêng & đưa đón", "전용 차량 & 공항 픽업"),
              t("Modern A/C vehicles sized to your group", "Xe đời mới phù hợp số khách & hành lý", "인원·수하물 맞춤 최신 전용 차량"),
              "shield",
            ],
            [
              "03",
              "services",
              t("Full travel companion", "Dịch vụ đồng hành", "여행 지원 서비스"),
              t("Guides, attraction tickets, hotels & visas", "HDV đa ngôn ngữ, vé, lưu trú & visa", "다국어 가이드, 티켓, 숙소 & 비자"),
              "chat",
            ],
          ].map(([number, target, label, description, icon]) => (
            <a className="hero-service-link" href={`#${target}`} key={target}>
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
