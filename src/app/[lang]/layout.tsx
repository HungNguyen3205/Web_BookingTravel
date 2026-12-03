import type { Metadata, Viewport } from "next";
import { Gowun_Batang, Noto_Sans_KR, Roboto } from "next/font/google";
import { notFound } from "next/navigation";
import { isLocale, locales, ogLocales, type Locale } from "@/lib/i18n";
import { marketFor, siteUrl } from "@/lib/market";
import "./site.css";
import "./pages.css";
import "./themes/phohoi.css";
import "./themes/hanji.css";

// Roboto for headings and body (ships Vietnamese glyphs). site.css maps both --serif and --sans to it.
const roboto = Roboto({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-roboto",
  display: "swap",
});

// Korean market: Noto Sans KR for Hangul body text, Gowun Batang (a calligraphic Korean serif) for headings.
const notoKr = Noto_Sans_KR({ weight: ["400", "500", "700"], variable: "--font-kr", display: "swap", preload: false });
const gowun = Gowun_Batang({ weight: ["400", "700"], variable: "--font-kr-serif", display: "swap", preload: false });


export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateViewport({ params }: LayoutProps<"/[lang]">): Promise<Viewport> {
  const { lang } = await params;
  return { themeColor: marketFor(isLocale(lang) ? lang : "en").themeColor };
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "en";
  const copy: Record<Locale, { title: string; description: string }> = {
    en: {
      title: "Da Nang Driver-Guide | Private Driver & Guide in Da Nang, Hoi An & Hue",
      description:
        "Private driver and local guide in Da Nang, Hoi An and Hue. Tailor-made tours, airport transfers and 4–16 seat cars with Mr. Lam — no deposit, pay on the last day.",
    },
    vi: {
      title: "Da Nang Driver-Guide | Tài xế riêng kiêm hướng dẫn viên Đà Nẵng – Hội An – Huế",
      description:
        "Tài xế riêng kiêm hướng dẫn viên tại Đà Nẵng, Hội An và Huế. Tour theo yêu cầu, đưa đón sân bay, xe 4–16 chỗ cùng Mr. Lam — không cọc, thanh toán ngày cuối.",
    },
    ko: {
      title: "Da Nang Driver-Guide | 다낭 · 호이안 · 후에 프라이빗 드라이버 가이드",
      description:
        "다낭, 호이안, 후에 프라이빗 기사 겸 현지 가이드. 맞춤 투어, 공항 픽업, 4~16인승 차량 — 선금 없이 마지막 날 결제. 람 기사님과 함께하세요.",
    },
  };
  const { title, description } = copy[locale];
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s | Da Nang Driver-Guide` },
    description,
    alternates: { canonical: `/${lang}`, languages: { en: "/en", vi: "/vi", ko: "/ko", "x-default": "/en" } },
    openGraph: {
      title,
      description,
      type: "website",
      locale: ogLocales[locale],
      siteName: "Da Nang Driver-Guide",
      images: [{ url: "/images/brand.webp", width: 900, height: 900 }],
    },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} data-theme={marketFor(lang).theme} className={`${roboto.variable} ${notoKr.variable} ${gowun.variable}`}>
      <body className="is-loading">
        <div id="preloader" aria-hidden="true">
          <div className="pre-mark">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" />
            </svg>
            <span>DN</span>
          </div>
          <p>Da Nang · Hoi An · Hue</p>
        </div>
        <div id="progress" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
