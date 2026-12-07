import Image from "next/image";
import Link from "next/link";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import type { TourCardData } from "@/lib/tour-catalog";
import { categoryLabels, formatPrice } from "@/lib/tour-categories";
import { Icon } from "../icons";

/** Image-led tour card: category + duration tags, places, title, price and an explore link. */
export function GdTourCard({ locale, tour, priority = false }: { locale: Locale; tour: TourCardData; priority?: boolean }) {
  const t = translator(locale);
  const price = formatPrice(tour.price);
  const places = tour.placeNames.slice(0, 3);
  return (
    <article className="gd-card">
      <div className="gd-card-media">
        <Image
          src={`/images/${tour.image}`}
          alt=""
          fill
          priority={priority}
          sizes="(max-width: 720px) 92vw, (max-width: 1020px) 46vw, 400px"
        />
        <div className="gd-card-tags">
          <span className={`gd-tag${tour.featured ? " is-gold" : ""}`}>
            {tour.featured ? (tour.badge ?? t("Best seller", "Nổi bật", "추천")) : categoryLabels[tour.category][locale]}
          </span>
          <span className="gd-tag is-light">{tour.duration}</span>
        </div>
      </div>
      <div className="gd-card-body">
        {places.length > 0 && (
          <div className="gd-card-meta">
            {places.map((p) => (
              <span key={p}>{p}</span>
            ))}
          </div>
        )}
        <h3>
          <Link href={href(locale, "tours", `/${tour.id}`)}>{tour.name}</Link>
        </h3>
        <p>{tour.description}</p>
        <div className="gd-card-foot">
          <div className="gd-price">
            <small>{price ? t("From", "Giá từ", "가격") : t("Price", "Giá", "가격")}</small>
            <b>{price ?? t("Personal quote", "Báo giá riêng", "맞춤 견적")}</b>
          </div>
          <span className="gd-card-go">
            {t("Explore", "Khám phá", "자세히")} <Icon name="arrow" />
          </span>
        </div>
      </div>
    </article>
  );
}
