import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { TeamPageView } from "@/components/site/gd/team-page";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { isLocale, translator } from "@/lib/i18n";
import { YEARS_EXPERIENCE } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/team">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/team",
    t("Our team – professional driver-guides in Central Vietnam", "Đội ngũ – tài xế kiêm HDV chuyên nghiệp miền Trung", "우리 팀 – 중부 베트남 전문 드라이버 가이드"),
    t(
      `More than a driver, more than a guide: qualified driver-guides with up to ${YEARS_EXPERIENCE} years in tourism across Da Nang, Hoi An and Hue.`,
      `Hơn cả tài xế, hơn cả hướng dẫn viên: đội ngũ có thẻ HDV, tới ${YEARS_EXPERIENCE} năm kinh nghiệm du lịch tại Đà Nẵng, Hội An và Huế.`,
      `기사 그 이상, 가이드 그 이상: 다낭·호이안·후에에서 최대 ${YEARS_EXPERIENCE}년 경력의 자격을 갖춘 드라이버 가이드 팀.`,
    ),
    "places/hai-van-pass.jpg",
  );
}

export default function Page({ params }: PageProps<"/[lang]/team">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <TeamRoute params={params} />
    </Suspense>
  );
}

async function TeamRoute({ params }: Pick<PageProps<"/[lang]/team">, "params">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const catalog = await getCatalog();
  return (
    <>
      <TeamPageView locale={lang} settings={catalog.settings} />
      <SiteEffects />
    </>
  );
}
