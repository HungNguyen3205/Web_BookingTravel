import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AboutPageView } from "@/components/site/gd/about-page";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { getGallery } from "@/lib/gallery-data";
import { isLocale, translator } from "@/lib/i18n";
import { YEARS_EXPERIENCE } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/about",
    t("About us – Mr. Lam & the driver-guide team", "Về chúng tôi – Anh Lâm & đội tài xế kiêm HDV", "회사 소개 – 람 팀장과 드라이버 가이드 팀"),
    t(
      `English-speaking driver-guides led by Mr. Lam, ${YEARS_EXPERIENCE}+ years across Da Nang, Hoi An and Hue.`,
      `Đội tài xế kiêm HDV giao tiếp tiếng Anh do anh Lâm dẫn dắt, hơn ${YEARS_EXPERIENCE} năm khắp Đà Nẵng, Hội An và Huế.`,
      `람 팀장이 이끄는 영어 소통 드라이버 가이드, 다낭·호이안·후에 ${YEARS_EXPERIENCE}년+ 경력.`,
    ),
    "team/mr-lam-portrait.webp",
  );
}

export default function Page({ params }: PageProps<"/[lang]/about">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <AboutRoute params={params} />
    </Suspense>
  );
}

async function AboutRoute({ params }: Pick<PageProps<"/[lang]/about">, "params">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const [catalog, gallery] = await Promise.all([getCatalog(), getGallery(lang)]);
  const tourCount = catalog.services.filter((s) => s.type === "tour" && !s.joinTour).length;
  return (
    <>
      <AboutPageView locale={lang} settings={catalog.settings} tourCount={tourCount} gallery={gallery} />
      <SiteEffects />
    </>
  );
}
