import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GdFooter } from "@/components/site/gd/chrome";
import { Header } from "@/components/site/header";
import { isLocale } from "@/lib/i18n";

/** Landing, tours and consult pages: header, footer and the floating concierge. (Videos and link-in-bio stay bare.) */
export default async function SiteChrome({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <>
      <Suspense fallback={<div className="header-fallback" />}>
        <Header locale={lang} />
      </Suspense>
      <main id="main">{children}</main>
      <Suspense fallback={null}>
        <GdFooter locale={lang} />
      </Suspense>
    </>
  );
}

