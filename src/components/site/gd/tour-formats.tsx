import Link from "next/link";
import { type Locale } from "@/lib/i18n";
import { TOUR_FORMATS, tourFormats, type TourFormat } from "@/lib/tour-formats";
import { Icon } from "../icons";

/**
 * Cards explaining ways to take a tour (private car + guide, join-in daily tour "tour ghép", group tour "tour đoàn").
 * Used on the /join-tours page; `actions` puts a button under a card (e.g. "Book a group tour").
 */
export function TourFormats({
  locale,
  offered = TOUR_FORMATS,
  actions = {},
}: {
  locale: Locale;
  offered?: readonly TourFormat[];
  actions?: Partial<Record<TourFormat, { href: string; label: string }>>;
}) {
  return (
    <div className="gd-formats">
      {offered.map((f) => {
        const info = tourFormats[f];
        const action = actions[f];
        return (
          <div key={f} className={`gd-format is-${f}`}>
            <span className="gd-format-ico" aria-hidden="true">
              <Icon name={info.icon} />
            </span>
            <span className="gd-format-text">
              <b>{info.name[locale]}</b>
              <small>{info.short[locale]}</small>
              <span>{info.body[locale]}</span>
              <span className="gd-format-points">
                {info.points.map((p) => (
                  <i key={p.en}>{p[locale]}</i>
                ))}
              </span>
              {action && (
                <Link className="gd-btn gd-format-btn" href={action.href}>
                  {action.label} <Icon name="arrow" />
                </Link>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
