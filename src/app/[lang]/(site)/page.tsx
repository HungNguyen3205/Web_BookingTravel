import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Home } from "@/components/site/home";
import { isLocale } from "@/lib/i18n";

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    // The catalog is read at request time (and then cached in memory), so the build never touches the database.
    <Suspense fallback={<div className="shell-fallback" />}>
      <Home locale={lang} />
    </Suspense>
  );
}
