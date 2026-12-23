import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { BRAND, translator, type Locale } from "@/lib/i18n";
import { ADDRESS, contactLinks, FACEBOOK_URL, GOOGLE_MAPS_URL, href, marketFor, type Channel } from "@/lib/market";
import { categoryLabels, joinLabel } from "@/lib/tour-catalog";
import { TravelConcierge } from "../travel-concierge";
import { BrandQr } from "../brand-qr";
import { GoogleReview } from "../google-review";

/** Footer + the floating travel concierge, shared by every public page. */
export async function GdFooter({ locale }: { locale: Locale }) {
  await connection();
  const { settings } = await getCatalog();
  const t = translator(locale);
  const links = contactLinks(settings);
  // The owner's name as each language says it (the admin setting is the English form, "Mr. Lam").
  const contact = !settings.contact || settings.contact === "Mr. Lam" ? t("Mr. Lam", "anh Lâm", "람 기사님") : settings.contact;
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
                <Image src="/images/logo.webp" alt={BRAND} width={1024} height={1024} sizes="160px" />
              </span>
              <p>
                {t(
                  "Private driver & local guide in Da Nang, Hoi An and Hue. Private car + guide, join-in daily tours or group tours.",
                  "Tài xế riêng kiêm hướng dẫn viên tại Đà Nẵng, Hội An và Huế. Xe riêng + HDV, tour ghép hằng ngày hoặc tour đoàn.",
                  "다낭 · 호이안 · 후에 프라이빗 기사 겸 현지 가이드. 전용 차량 + 가이드, 매일 조인 투어, 단체 투어.",
                )}
              </p>
              <p>{ADDRESS}</p>
            </div>
            <div>
              <h4>{t("Tours", "Tour", "투어")}</h4>
              <Link href={tours}>{t("All tours", "Tất cả tour", "전체 투어")}</Link>
              <Link href={`${tours}?cat=multi`}>{categoryLabels.multi[locale]}</Link>
              <Link href={`${tours}?cat=day`}>{categoryLabels.day[locale]}</Link>
              <Link href={href(locale, "joinTours")}>{joinLabel[locale]}</Link>
              <GoogleReview locale={locale} />
            </div>
            <div>
              <h4>{t("Explore", "Khám phá", "둘러보기")}</h4>
              <Link href={href(locale, "destinations")}>{t("Destinations", "Điểm đến", "여행지")}</Link>
              <Link href={href(locale, "team")}>{t("Our team", "Đội ngũ", "우리 팀")}</Link>
              <Link href={href(locale, "about")}>{t("About Mr. Lam", "Về anh Lâm", "람 팀장 소개")}</Link>
              <Link href={href(locale, "gallery")}>{t("Photo gallery", "Thư viện ảnh", "포토 갤러리")}</Link>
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
              © {new Date().getFullYear()} <span translate="no">{BRAND}</span>
            </span>
            <a className="gd-by" href="https://danava.com.vn" target="_blank" rel="noopener" title="Danava Solutions — danava.com.vn">
              <small>{t("Website built by", "Website được xây dựng bởi", "웹사이트 제작")}</small>
              <span className="gd-by-logo">
                <Image src="/images/danava-logo.webp" alt="Danava Solutions" width={629} height={160} sizes="140px" />
              </span>
            </a>
            <Link href="/admin" prefetch={false}>
              Admin
            </Link>
          </div>
        </div>
      </div>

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
