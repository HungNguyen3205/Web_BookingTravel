import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site/chrome";
import { Header } from "@/components/site/header";
import { isLocale } from "@/lib/i18n";

/** Landing + tour pages: header, footer and floating contact buttons. (Videos and link-in-bio stay bare.) */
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
        <SiteFooter locale={lang} />
      </Suspense>
    </>
  );
}
