import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReelsFeed } from "@/components/site/reels-feed";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { getVideos } from "@/lib/video-data";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { contactLinks } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/videos">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/videos",
    t("Videos — Central Vietnam by private car", "Video — Miền Trung bằng xe riêng", "영상 — 전용 차량으로 떠나는 베트남 중부"),
    t(
      "Swipe through Hoi An lanterns, the Golden Bridge and the coast road — then book your private driver-guide.",
      "Lướt xem Hội An lên đèn, Cầu Vàng, đường biển — rồi đặt xe riêng kiêm hướng dẫn viên.",
      "호이안 등불, 골든브릿지, 해안 도로를 넘겨 보고 — 프라이빗 드라이버 가이드를 예약하세요.",
    ),
    "places/hoi-an.jpg",
  );
}

export default function Page({ params, searchParams }: PageProps<"/[lang]/videos">) {
  return (
    <Suspense fallback={<div className="reels" />}>
      <Videos params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Videos({ params, searchParams }: Pick<PageProps<"/[lang]/videos">, "params" | "searchParams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  await connection();
  const { v } = await searchParams;
  const [{ settings }, videos] = await Promise.all([getCatalog(), getVideos()]);
  return (
    <main id="main" className="bare">
      <ReelsFeed locale={locale} videos={videos} whatsapp={contactLinks(settings).whatsapp} start={typeof v === "string" ? v : undefined} />
      <SiteEffects />
    </main>
  );
}
