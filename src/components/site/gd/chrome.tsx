import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { todayInVietnam } from "@/lib/booking";
import { getCatalog } from "@/lib/catalog";
import { BRAND, translator, type Locale } from "@/lib/i18n";
import { ADDRESS, contactLinks, FACEBOOK_URL, href, marketFor, type Channel } from "@/lib/market";
import { categoryLabels } from "@/lib/tour-catalog";
import { viewServices } from "@/lib/views";
import { TravelConcierge } from "../travel-concierge";

/** Footer + the floating travel concierge, shared by every public page. */
export async function GdFooter({ locale }: { locale: Locale }) {
  await connection();
  const { settings, services } = await getCatalog();
  const t = translator(locale);
  const links = contactLinks(settings);
  const contact = settings.contact ?? "Mr. Lam";
  const label: Record<Channel, string> = {
    whatsapp: `WhatsApp · ${settings.phone}`,
    zalo: `Zalo · ${contact}`,
    phone: `${t("Call", "Gọi", "전화")} · ${settings.phone}`,
  };
  const tours = href(locale, "tours");

  return (
    <>
      <div role="contentinfo" className="gd-footer">
        <div className="gd-wrap">
          <div className="gd-footer-top">
            <p className="gd-footer-sign">
              {t("Your journey.", "Hành trình của bạn.", "당신의 여정.")} <em>{t("Your pace.", "Nhịp điệu của bạn.", "당신의 속도.")}</em>
            </p>
            <Link className="gd-btn" href={href(locale, "consult")}>
              {t("Plan my trip", "Lên lịch trình cùng chúng tôi", "여행 상담하기")}
            </Link>
          </div>
          <div className="gd-footer-grid">
            <div>
              <span className="gd-footer-logo">
                <Image src="/images/logo.webp" alt={BRAND} width={900} height={600} sizes="70px" />
              </span>
              <p>
                {t(
                  "Private driver & local guide in Da Nang, Hoi An and Hue. Private trips only — no deposit, pay on the last day.",
                  "Tài xế riêng kiêm hướng dẫn viên tại Đà Nẵng, Hội An và Huế. Chỉ đi riêng — không cọc, thanh toán ngày cuối.",
                  "다낭 · 호이안 · 후에 프라이빗 기사 겸 현지 가이드. 100% 단독 여행 — 선금 없이 마지막 날 결제.",
                )}
              </p>
              <p>{ADDRESS}</p>
            </div>
            <div>
              <h4>{t("Tours", "Tour", "투어")}</h4>
              <Link href={tours}>{t("All tours", "Tất cả tour", "전체 투어")}</Link>
              <Link href={`${tours}?cat=multi`}>{categoryLabels.multi[locale]}</Link>
              <Link href={`${tours}?cat=day`}>{categoryLabels.day[locale]}</Link>
              <Link href={`${tours}?cat=transfer`}>{categoryLabels.transfer[locale]}</Link>
            </div>
            <div>
              <h4>{t("Explore", "Khám phá", "둘러보기")}</h4>
              <Link href={`${href(locale, "home")}#about`}>{t("About us", "Về chúng tôi", "소개")}</Link>
              <Link href={href(locale, "videos")}>{t("Videos", "Video", "영상")}</Link>
              <Link href={href(locale, "consult")}>{t("Free consultation", "Tư vấn miễn phí", "무료 상담")}</Link>
              <Link href={href(locale, "links")}>{t("All our links", "Tất cả liên kết", "모든 링크")}</Link>
            </div>
            <div>
              <h4>{t("Contact", "Liên hệ", "문의")}</h4>
              {marketFor(locale).channels.map((c) => (
                <a key={c} href={links[c]} target={c === "phone" ? undefined : "_blank"} rel="noopener">
                  {label[c]}
                </a>
              ))}
              <a href={FACEBOOK_URL} target="_blank" rel="noopener">
                Facebook · Private Driver Guide
              </a>
            </div>
          </div>
          <div className="gd-footer-base">
            <span>
              © {new Date().getFullYear()} {BRAND}
            </span>
            <Link href="/admin" prefetch={false}>
              Admin
            </Link>
          </div>
        </div>
      </div>

      <TravelConcierge
        locale={locale}
        minDate={todayInVietnam()}
        services={viewServices(locale, services)}
        whatsapp={links.whatsapp}
        zalo={links.zalo}
        phone={links.phone}
        phoneDisplay={settings.phone}
      />
    </>
  );
}
