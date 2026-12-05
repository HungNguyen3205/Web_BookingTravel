"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import type { ServiceView } from "@/lib/views";
import { cssVars } from "./hero-art";
import { Icon } from "./icons";

type Filter = "all" | "tour" | "transfer";

/** Tour cards linking to their detail pages, with an optional type filter. */
export function Tours({ locale, services, filters = true }: { locale: Locale; services: ServiceView[]; filters?: boolean }) {
  const t = translator(locale);
  const [filter, setFilter] = useState<Filter>("all");
  const shown = services.filter((s) => filter === "all" || s.type === filter);
  const options: [Filter, string][] = [
    ["all", t("All", "Tất cả", "전체")],
    ["tour", t("Private tours", "Tour riêng", "프라이빗 투어")],
    ["transfer", t("Cars & transfers", "Xe & đưa đón", "차량 & 픽업")],
  ];

  return (
    <>
      {filters && (
        <div className="filters reveal" role="group" aria-label={t("Filter services", "Lọc dịch vụ", "서비스 필터")}>
          {options.map(([id, label]) => (
            <button key={id} type="button" className={filter === id ? "active" : undefined} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="cards">
        {shown.map((s, i) => (
          <TourCard key={s.id} locale={locale} service={s} delay={(i % 3) * 90} index={i + 1} />
        ))}
      </div>
    </>
  );
}

export function TourCard({
  locale,
  service: s,
  delay = 0,
  index,
}: {
  locale: Locale;
  service: ServiceView;
  delay?: number;
  index?: number;
}) {
  const t = translator(locale);
  const categoryLabel =
    s.type === "transfer"
      ? t("PRIVATE TRANSFER", "XE RIÊNG & ĐƯA ĐÓN", "전용 차량")
      : t("PRIVATE TOUR", "TOUR RIÊNG CAO CẤP", "프라이빗 투어");

  return (
    <article className="card reveal" style={cssVars({ "--d": `${delay}ms` })}>
      <Link href={href(locale, "tours", `/${s.id}`)} className="card-link" aria-label={s.name} />
      <div className="card-media">
        <Image
          src={`/images/${s.image}`}
          alt={`${s.name} — ${s.duration}`}
          fill
          sizes="(max-width: 650px) 92vw, (max-width: 1100px) 46vw, 440px"
        />
        <span className="card-media-shade" aria-hidden="true" />
        {s.featured && (
          <span className={`chip chip-best${s.id === "countryside" ? " chip-signature" : ""}`}>
            {s.badge ?? t("Best selling", "Nổi bật", "추천")}
          </span>
        )}
        <span className="chip chip-duration">{s.duration}</span>
      </div>
      <div className="card-body">
        <div className="card-meta">
          <span>{categoryLabel}</span>
          {index != null ? <em>{String(index).padStart(2, "0")}</em> : null}
        </div>
        <h3>{s.name}</h3>
        <p>{s.description}</p>
        <div className="card-foot">
          <p className="price">
            {s.price != null
              ? `${s.price.toLocaleString("vi-VN")} VND`
              : t("Personal quote", "Nhận báo giá riêng", "맞춤 견적")}
          </p>
          <span className="card-cta-pill">
            {t("Details", "Xem chi tiết", "자세히 보기")} <Icon name="arrow" />
          </span>
        </div>
      </div>
    </article>
  );
}
