import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GuideDetail, guideHeadline } from "@/components/site/guide/pages";
import { getGuideViews } from "@/lib/guides";
import { isLocale } from "@/lib/i18n";
import { mediaSrc } from "@/lib/media-url";
import { asLocale, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/destinations/[slug]">) {
  const { lang, slug } = await params;
  await connection();
  const locale = asLocale(lang);
  const guide = (await getGuideViews(locale)).find((g) => g.id === slug);
  if (!guide) return {};
  const description = `${guide.tagline}. ${guide.spots.map((s) => s.name).join(" · ")}`;
  return pageMeta(lang, `/destinations/${slug}`, guideHeadline(locale, guide), description.slice(0, 300), guide.cover ? mediaSrc(guide.cover) : undefined);
}

export default function Page({ params }: PageProps<"/[lang]/destinations/[slug]">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: Pick<PageProps<"/[lang]/destinations/[slug]">, "params">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const guides = await getGuideViews(lang);
  const guide = guides.find((g) => g.id === slug);
  if (!guide) notFound();
  return <GuideDetail locale={lang} guide={guide} others={guides.filter((g) => g.id !== slug)} />;
}
