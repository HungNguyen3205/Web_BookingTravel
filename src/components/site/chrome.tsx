import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { BRAND, translator, type Locale } from "@/lib/i18n";
import { ADDRESS, contactLinks, FACEBOOK_URL, GOOGLE_MAPS_URL, href, marketFor, section, type Channel } from "@/lib/market";
import { TravelConcierge } from "./travel-concierge";
import { BrandQr } from "./brand-qr";

/** Site footer + floating contact buttons, shared by every page. Reads the cached site settings. */
export async function SiteFooter({ locale }: { locale: Locale }) {
  await connection();
  const { settings } = await getCatalog();
  const t = translator(locale);
  const links = contactLinks(settings);
  const market = marketFor(locale);
  const contact = !settings.contact || settings.contact === "Mr. Lam" ? t("Mr. Lam", "anh Lâm", "람 기사님") : settings.contact;
  const label: Record<Channel, string> = {
    whatsapp: `WhatsApp · ${settings.phone}`,
    zalo: `Zalo · ${contact}`,
    phone: `${t("Call", "Gọi", "전화")} · ${settings.phone}`,
  };

  return (
    <>
      <footer id="footer">
        <div className="foot-motif" aria-hidden="true" />
        <div className="foot-sign">
          {t("Your journey.", "Hành trình của bạn.", "당신의 여정.")} <em>{t("Your pace.", "Nhịp điệu của bạn.", "당신의 속도.")}</em>
        </div>
        <div className="foot-grid">
          <div>
            <Image className="foot-logo" src="/images/logo.webp" alt={BRAND} width={1024} height={1024} sizes="220px" />
            <p>
              {t(
                "Private driver & local guide in Da Nang, Hoi An and Hue. Private trips only — no deposit, pay on the last day.",
                "Tài xế riêng kiêm hướng dẫn viên tại Đà Nẵng, Hội An và Huế. Chỉ đi riêng — không cọc, thanh toán ngày cuối.",
                "다낭 · 호이안 · 후에 프라이빗 기사 겸 현지 가이드. 100% 단독 여행 — 선금 없이 마지막 날 결제.",
              )}
            </p>
            <p className="foot-address">{ADDRESS}</p>
          </div>
          <div>
            <small>{t("Contact", "Liên hệ", "문의")}</small>
            {market.channels.map((c) => (
              <a key={c} href={links[c]} target={c === "phone" ? undefined : "_blank"} rel="noopener">
                {label[c]}
              </a>
            ))}
            <a href={FACEBOOK_URL} target="_blank" rel="noopener">
              Facebook · Private Driver Guide
            </a>
          </div>
          <div>
            <small>{t("Explore", "Khám phá", "둘러보기")}</small>
            <Link href={section(locale, "tours")}>{t("Tours", "Tour", "투어")}</Link>
            <Link href={section(locale, "itinerary")}>{t("5-Day Journey", "Hành trình 5 ngày", "5일 여정")}</Link>
            <Link href={section(locale, "fleet")}>{t("Private car & transfers", "Thuê xe & đưa đón", "전용 차량 & 픽업")}</Link>
            <Link href={href(locale, "videos")}>{t("Videos", "Video", "영상")}</Link>
            <Link href={href(locale, "links")}>{t("All our links", "Tất cả liên kết", "모든 링크")}</Link>
            <Link href={section(locale, "booking")}>{t("Book & contact", "Đặt xe & liên hệ", "예약 · 문의")}</Link>
          </div>
        </div>
        <div className="foot-base">
          <span>
            © {new Date().getFullYear()} {BRAND}
          </span>
          <Link href="/admin" prefetch={false}>
            Admin
          </Link>
        </div>
      </footer>

      <TravelConcierge
        locale={locale}
        whatsapp={links.whatsapp}
        zalo={links.zalo}
        phone={links.phone}
        phoneDisplay={settings.phone}
        facebook={FACEBOOK_URL}
        maps={GOOGLE_MAPS_URL}
        qr={{
          zalo: <BrandQr url={links.zalo} brand="zalo" label="Zalo QR" />,
          whatsapp: <BrandQr url={links.whatsapp} brand="whatsapp" label="WhatsApp QR" />,
        }}
      />
    </>
  );
}
