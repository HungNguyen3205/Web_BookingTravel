import Image from "next/image";
import { translator, type Locale } from "@/lib/i18n";
import { YEARS_EXPERIENCE } from "@/lib/market";
import { Icon } from "./icons";
import { PlannerPrompt } from "./planner-prompt";

export function LightHero({ locale, title, lead }: { locale: Locale; title: string; lead: string }) {
  const t = translator(locale);
  const words = title.split(" ");
  return (
    <section className="hero light-tour-hero" id="hero">
      <div className="light-hero-landscape">
        <Image
          src="/images/places/ba-na-hills-2.jpg"
          alt={t("Golden Bridge at Ba Na Hills above the clouds in Da Nang", "Cầu Vàng trên đỉnh Bà Nà Hills giữa biển mây Đà Nẵng", "구름 위의 다낭 바나힐 골든브릿지")}
          fill
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <span className="hero-watermark" aria-hidden="true">DA NANG</span>
      <div className="light-hero-layout">
        <div className="light-hero-copy">
          <p className="eyebrow"><span className="line" /> PREMIUM &amp; TAILOR-MADE</p>
          <p className="hero-destinations">DA NANG <i /> HOI AN <i /> HUE</p>
          <h1>{words.slice(0, -2).join(" ")} <em>{words.slice(-2).join(" ")}</em></h1>
          <p className="light-hero-lead">{lead}</p>
          <div className="light-hero-actions">
            <a className="button" href="#booking">
              {t("Design my private tour", "Thiết kế tour riêng", "맞춤 투어 만들기")} <Icon name="arrow" />
            </a>
            <a className="ghost-dark" href="#best-selling">{t("Explore our tours", "Khám phá các tour", "투어 둘러보기")} <Icon name="arrow" /></a>
          </div>
          <div className="light-hero-trust">
            <span><b>{YEARS_EXPERIENCE}+</b> {t("years of local experience", "năm kinh nghiệm dẫn khách", "년 이상 현지 경력")}</span>
            <span><Icon name="shield" /> {t("Your driver is your local guide", "Tài xế kiêm hướng dẫn viên riêng", "기사님이 곧 전담 가이드")}</span>
          </div>
        </div>
        <div className="light-hero-caption">
          <span className="caption-pin" aria-hidden="true">↗</span>
          <div>
            <small>{t("A LITTLE INSPIRATION", "MỘT CHÚT CẢM HỨNG", "여행의 영감")}</small>
            <strong>{t("Above the clouds, Ba Na Hills", "Chạm mây trên đỉnh Bà Nà", "구름 위의 바나힐")}</strong>
          </div>
        </div>
      </div>
      <div className="light-hero-bottom">
        <PlannerPrompt locale={locale} />
        <div className="hero-service-links">
          {[
            ["01", "tours", t("Private tours", "Tour thiết kế riêng", "프라이빗 투어"), t("Journeys shaped around you", "Lịch trình theo sở thích của bạn", "취향에 맞춘 여행"), "sun"],
            ["02", "fleet", t("Cars & airport transfers", "Xe riêng & đưa đón", "전용 차량 & 공항 픽업"), t("A comfortable ride, at your pace", "Thoải mái trên từng cung đường", "편안하고 여유로운 이동"), "shield"],
            ["03", "services", t("Your travel essentials", "Dịch vụ đồng hành", "여행 지원 서비스"), t("Guides, tickets & stays", "Hướng dẫn viên, vé & lưu trú", "가이드, 티켓 & 숙박"), "chat"],
          ].map(([number, target, label, description, icon]) => (
            <a className="hero-service-link" href={`#${target}`} key={target}>
              <span className="service-number">{number}</span>
              <div><strong>{label}</strong><small>{description}</small></div>
              <Icon name={icon as "sun" | "shield" | "chat"} />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
