import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Dancing_Script, Great_Vibes, Noto_Sans_KR, Noto_Serif, Playfair_Display, Roboto } from "next/font/google";
import { notFound } from "next/navigation";
import { isLocale, locales, ogLocales, type Locale } from "@/lib/i18n";
import { marketFor, siteUrl, YEARS_EXPERIENCE } from "@/lib/market";
import "./site.css";
import "./pages.css";
import "./themes/royal.css";
import "./themes/hanji.css";
import "./themes/light-tours.css";
import "./themes/concierge.css";
import "./gd.css";
import "./guide.css";

// Quiet-luxury coastal editorial trio (full Vietnamese diacritics):
// Noto Serif (Roman + Italic) for editorial display headings, Be Vietnam Pro for crisp UI & body, Great Vibes for calligraphic flourish.
const notoSerif = Noto_Serif({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-script",
  display: "swap",
  preload: false,
});

// Hero slogan: a handwriting face with sturdier strokes than Great Vibes, readable over the photo.
const dancingScript = Dancing_Script({
  subsets: ["latin", "vietnamese"],
  weight: ["600"],
  variable: "--font-hand",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["700", "800"],
  style: ["italic"],
  variable: "--font-display",
  display: "swap",
});

// Roboto: the "15+ years" badge in the home about section.
const roboto = Roboto({ subsets: ["latin", "vietnamese"], weight: ["500", "700"], variable: "--font-roboto", display: "swap", preload: false });

// Noto Sans KR fills in Hangul on /ko.
const notoKr = Noto_Sans_KR({ weight: ["400", "500", "700"], variable: "--font-kr", display: "swap", preload: false });


export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateViewport({ params }: LayoutProps<"/[lang]">): Promise<Viewport> {
  const { lang } = await params;
  // No maximum-scale / user-scalable: guests must be able to pinch-zoom. viewport-fit=cover enables env(safe-area-inset-*).
  return { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: marketFor(isLocale(lang) ? lang : "en").themeColor };
}

/** Share image: the Golden Bridge "Đà Nẵng" artwork with the brand band (1200×630, Open Graph standard). */
const OG_IMAGE = { url: "/images/og-da-nang.jpg", width: 1200, height: 630, alt: "Da Nang Private Driver-Guide — Golden Bridge, Da Nang" };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "en";
  // Search titles stay within ~60 characters and descriptions within ~155 (what Google shows); keyword first.
  const copy: Record<Locale, { title: string; description: string }> = {
    en: {
      title: "Da Nang Private Driver & Tour Guide | Hoi An & Hue Tours",
      description: `Private tours in Da Nang, Hoi An & Hue with Mr. Lam, an English-speaking driver-guide with ${YEARS_EXPERIENCE}+ years' experience. Flexible plans, no deposit.`,
    },
    vi: {
      title: "Tour riêng Đà Nẵng, Hội An, Huế | Da Nang Private Driver-Guide",
      description: `Tour riêng Đà Nẵng, Hội An, Huế cùng tài xế kiêm hướng dẫn viên ${YEARS_EXPERIENCE}+ năm kinh nghiệm. Lịch trình linh hoạt, không ép mua sắm, không cọc – thanh toán ngày cuối.`,
    },
    ko: {
      title: "다낭 프라이빗 투어 · 기사 겸 가이드 | 호이안 · 후에",
      description: `다낭·호이안·후에 프라이빗 투어. ${YEARS_EXPERIENCE}년+ 경력의 영어 가능 기사 겸 가이드와 함께 — 유연한 일정, 쇼핑 강요 없음, 선금 없이 마지막 날 결제.`,
    },
  };
  const { title, description } = copy[locale];
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s | Da Nang Private Driver-Guide` },
    description,
    alternates: { canonical: `/${lang}`, languages: { en: "/en", vi: "/vi", ko: "/ko", "x-default": "/en" } },
    openGraph: {
      title,
      description,
      type: "website",
      locale: ogLocales[locale],
      siteName: "Da Nang Private Driver-Guide",
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} data-theme={marketFor(lang).theme} className={`${notoSerif.variable} ${beVietnam.variable} ${greatVibes.variable} ${dancingScript.variable} ${playfairDisplay.variable} ${notoKr.variable} ${roboto.variable}`}>
      <body>
        <a className="skip-link" href="#main">{lang === "vi" ? "Đến nội dung chính" : lang === "ko" ? "본문으로 바로가기" : "Skip to content"}</a>
        <div id="progress" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
