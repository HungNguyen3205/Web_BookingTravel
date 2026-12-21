import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ServicePageView } from "@/components/site/gd/service-page";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { isLocale, type Locale } from "@/lib/i18n";
import { asLocale, pageMeta } from "@/lib/seo";
import { isServiceSlug, SERVICE_SLUGS, servicePages } from "@/lib/service-pages";
import { toCardData } from "@/lib/tour-catalog";
import { viewServices } from "@/lib/views";

export function generateStaticParams() {
  return SERVICE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/services/[slug]">) {
  const { lang, slug } = await params;
  if (!isServiceSlug(slug)) return {};
  const locale = asLocale(lang);
  const page = servicePages[slug];
  return pageMeta(lang, `/services/${slug}`, `${page.name[locale]} – ${page.em[locale]}`, page.lead[locale], page.photos[0]);
}

export default function Page({ params }: PageProps<"/[lang]/services/[slug]">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <ServiceRoute params={params} />
    </Suspense>
  );
}

async function ServiceRoute({ params }: Pick<PageProps<"/[lang]/services/[slug]">, "params">) {
  const { lang, slug } = await params;
  if (!isLocale(lang) || !isServiceSlug(slug)) notFound();
  await connection();
  const catalog = await getCatalog();
  const locale: Locale = lang;
  const page = servicePages[slug];
  const cards = viewServices(locale, catalog.services.filter((s) => !s.joinTour)).map((s) => toCardData(locale, s));
  const related = page.related.ids
    ? page.related.ids.map((id) => cards.find((c) => c.id === id)).filter((c) => c != null)
    : cards.filter((c) => c.category === page.related.cat);
  return (
    <>
      <ServicePageView locale={locale} page={page} settings={catalog.settings} related={related} />
      <SiteEffects />
    </>
  );
}
