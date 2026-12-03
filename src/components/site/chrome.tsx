import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { BRAND, translator, type Locale } from "@/lib/i18n";
import { ADDRESS, contactLinks, FACEBOOK_URL, href, marketFor, section, type Channel } from "@/lib/market";
import { WhatsAppIcon } from "./icons";

/** Site footer + floating contact buttons, shared by every page. Reads the cached site settings. */
export async function SiteFooter({ locale }: { locale: Locale }) {
  await connection();
  const { settings } = await getCatalog();
  const t = translator(locale);
  const links = contactLinks(settings);
  const market = marketFor(locale);
  const contact = settings.contact ?? "Mr. Lam";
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
            <Image className="foot-logo" src="/images/logo.webp" alt={BRAND} width={900} height={600} sizes="220px" />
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

      <div className="floating">
        {[...market.channels].reverse().map((c) =>
          c === "whatsapp" ? (
            <a key={c} className="fab wa" href={links.whatsapp} target="_blank" rel="noopener" aria-label="WhatsApp">
              <WhatsAppIcon />
            </a>
          ) : c === "zalo" ? (
            <a key={c} className="fab zalo" href={links.zalo} target="_blank" rel="noopener" aria-label="Zalo">
              Zalo
            </a>
          ) : (
            <a key={c} className="fab call" href={links.phone} aria-label={t("Call", "Gọi điện", "전화")}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
              </svg>
            </a>
          ),
        )}
      </div>
    </>
  );
}
