import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import type { TourCardData } from "@/lib/tour-catalog";
import { categoryLabels, contactPrice } from "@/lib/tour-categories";
import { Icon } from "../icons";

/** Image-led tour card: badge on the photo, location pin, then title, summary, price, duration and a details button. */
/** `query` is appended to the tour link, e.g. "?format=join" so the tour page opens with "Tour ghép" chosen. */
export function GdTourCard({ locale, tour, priority = false, query = "" }: { locale: Locale; tour: TourCardData; priority?: boolean; query?: string }) {
  const t = translator(locale);
  const place = tour.placeNames.slice(0, 2).join(" · ");
  return (
    <article className="gd-card">
      <div className="gd-card-media">
        <Image
          src={imgPath(tour.image)}
          alt=""
          fill
          priority={priority}
          sizes="(max-width: 720px) 92vw, (max-width: 1020px) 46vw, 400px"
        />
        <div className="gd-card-tags">
          <span className={`gd-tag${tour.featured ? " is-gold" : ""}`}>
            {tour.featured ? (tour.badge ?? t("Best seller", "Nổi bật", "추천")) : categoryLabels[tour.category][locale]}
          </span>
        </div>
        {place && (
          <span className="gd-card-pin">
            <Icon name="pin" /> {place}
          </span>
        )}
      </div>
      <div className="gd-card-body">
        <h3>
          <Link href={href(locale, "tours", `/${tour.id}${query}`)} data-auto-translate={tour.autoName || undefined} data-translate-source={tour.nameSource || undefined}>{tour.name}</Link>
        </h3>
        {tour.description && <p data-auto-translate={tour.autoDescription || undefined} data-translate-source={tour.descriptionSource || undefined}>{tour.description}</p>}
        {tour.duration && (
          <span className="gd-card-time">
            <Icon name="calendar" />
            {t("Duration", "Thời gian", "일정")}
            <b data-auto-translate={tour.autoDuration || undefined} data-translate-source={tour.durationSource || undefined}>{tour.duration}</b>
          </span>
        )}
        <div className="gd-card-foot">
          <span className="gd-card-price">
            <small>{t("Price", "Giá", "가격")}</small>
            <b>{contactPrice[locale]}</b>
          </span>
          <span className="gd-card-btn">
            {t("Details", "Chi tiết", "자세히")} <Icon name="arrow" />
          </span>
        </div>
      </div>
    </article>
  );
}
