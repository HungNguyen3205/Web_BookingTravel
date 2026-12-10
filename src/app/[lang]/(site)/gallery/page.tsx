import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GdCta, GdPageHero } from "@/components/site/gd/blocks";
import { Gallery } from "@/components/site/gd/gallery";
import { SiteEffects } from "@/components/site/site-effects";
import { getCatalog } from "@/lib/catalog";
import { getGallery } from "@/lib/gallery-data";
import { isLocale, translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { asLocale, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/gallery">) {
  const { lang } = await params;
  const t = translator(asLocale(lang));
  return pageMeta(
    lang,
    "/gallery",
    t("Photo gallery – trips with our guests in Da Nang, Hoi An & Hue", "Thư viện ảnh – hành trình cùng khách tại Đà Nẵng, Hội An & Huế", "포토 갤러리 – 다낭 · 호이안 · 후에 여행 순간"),
    t(
      "Real moments from our private tours: Golden Bridge, Hoi An lanterns, coconut forest, Hue and the guests who travelled with us.",
      "Khoảnh khắc thật từ các chuyến đi riêng: Cầu Vàng, đèn lồng Hội An, rừng dừa, Huế và những vị khách đã đồng hành cùng chúng tôi.",
      "프라이빗 투어의 실제 순간들: 골든브릿지, 호이안 등불, 코코넛 숲, 후에, 그리고 함께한 고객들.",
    ),
    "gallery/g002.webp",
  );
}

export default function Page({ params }: PageProps<"/[lang]/gallery">) {
  return (
    <Suspense fallback={<div className="shell-fallback" />}>
      <GalleryPage params={params} />
    </Suspense>
  );
}

async function GalleryPage({ params }: Pick<PageProps<"/[lang]/gallery">, "params">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await connection();
  const locale: Locale = lang;
  const [catalog, galleryPhotos] = await Promise.all([getCatalog(), getGallery(locale)]);
  const t = translator(locale);

  return (
    <div className="gd-page">
      <GdPageHero
        locale={locale}
        image="gallery/g002.webp"
        crumbs={[{ label: t("Home", "Trang chủ", "홈"), href: href(locale, "home") }, { label: t("Gallery", "Thư viện ảnh", "갤러리") }]}
        kicker={t(`${galleryPhotos.length} photos · Real trips`, `${galleryPhotos.length} ảnh · Chuyến đi thật`, `사진 ${galleryPhotos.length}장 · 실제 여행`)}
        title={
          <>
            {t("Moments from", "Khoảnh khắc", "함께한")} <em>{t("the road", "trên mọi hành trình", "여행의 순간")}</em>
          </>
        }
        lead={t(
          "Golden Bridge mornings, lantern-lit evenings in Hoi An, basket boats in the coconut forest — and the guests who shared them with us.",
          "Buổi sáng trên Cầu Vàng, phố Hội An lên đèn, thuyền thúng giữa rừng dừa — và những vị khách đã cùng chúng tôi đi qua.",
          "골든브릿지의 아침, 등불이 켜진 호이안의 저녁, 코코넛 숲의 바구니배 — 그리고 그 순간을 함께한 고객들.",
        )}
      />
      <Gallery locale={locale} photos={galleryPhotos} />
      <GdCta locale={locale} settings={catalog.settings} image="gallery/g005.webp" />
      <SiteEffects />
    </div>
  );
}
