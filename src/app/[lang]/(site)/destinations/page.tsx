import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuideIndex } from "@/components/site/guide/pages";
import { isLocale, translator } from "@/lib/i18n";
import { asLocale, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/destinations">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/destinations",
    t("Central Vietnam destinations – Da Nang, Hoi An, Hue & Quang Binh", "Điểm đến miền Trung – Đà Nẵng, Hội An, Huế & Quảng Bình", "베트남 중부 여행지 – 다낭 · 호이안 · 후에 · 꽝빈"),
    t(
      "What to see in Da Nang, Hoi An, Hue and Quang Binh: the most famous places of each destination, with photos and local tips from your private driver-guide.",
      "Đà Nẵng, Hội An, Huế, Quảng Bình có gì nổi bật? Những địa danh nổi tiếng nhất của từng nơi, kèm hình ảnh và kinh nghiệm từ tài xế kiêm hướng dẫn viên địa phương.",
      "다낭, 호이안, 후에, 꽝빈에서 꼭 봐야 할 명소를 사진과 현지 드라이버 가이드의 팁과 함께 소개해요.",
    ),
  );
}

export default function Page({ params }: PageProps<"/[lang]/destinations">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: Pick<PageProps<"/[lang]/destinations">, "params">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <GuideIndex locale={lang} />;
}
