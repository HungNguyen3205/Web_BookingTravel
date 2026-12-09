import { imgPath } from "@/lib/media-url";
import Link from "next/link";
import type { TourBoardRow } from "@/lib/admin/bookings";
import { formatDate, money } from "@/lib/admin/labels";
import { serviceImage } from "@/lib/views";

/** A tour as a postcard: photo, name, and how many people registered. */
export function TourCard({ tour: t, index = 0, editable = false }: { tour: TourBoardRow; index?: number; editable?: boolean }) {
  return (
    <article className="adm-tour adm-rise flex flex-col" style={{ animationDelay: `${index * 70}ms` }}>
      <div className="adm-photo">
        {/* eslint-disable-next-line @next/next/no-img-element -- small local photo */}
        <img src={imgPath(serviceImage(t.id, t.image))} alt="" loading="lazy" />
        <span className="absolute left-4 top-4 z-10 rounded-full bg-night/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold-light backdrop-blur">
          {t.type === "tour" ? "Tour" : "Xe / đưa đón"}
        </span>
        {!t.active && <span className="absolute right-4 top-4 z-10 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-slate-700">Đang ẩn</span>}
        {t.waiting > 0 && (
          <span className="absolute right-4 top-4 z-10 rounded-full bg-gold-light px-3 py-1 text-[11px] font-bold text-night shadow">{t.waiting} yêu cầu mới</span>
        )}
        <h3 className="absolute inset-x-5 bottom-4 z-10 text-xl font-semibold leading-snug text-white drop-shadow">{t.name}</h3>
      </div>
      <div className="grid grid-cols-3 divide-x divide-dashed divide-line border-b border-dashed border-line text-center">
        {[
          [t.registrations, "lượt đăng ký"],
          [t.guests, "khách"],
          [t.upcoming, "sắp đi"],
        ].map(([n, label]) => (
          <div key={label} className="px-2 py-4">
            <b className="block text-3xl font-semibold tabular-nums text-ink">{n}</b>
            <small className="text-xs text-muted">{label}</small>
          </div>
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-3 px-5 py-4">
        {t.featured && <span className="w-fit rounded-full bg-gold-light/30 px-3 py-1 text-[11px] font-medium text-ink">Best selling Tour</span>}
        <p className="text-sm text-muted">
          {t.next ? (
            <>
              Chuyến gần nhất: <b className="text-ink">{formatDate(t.next)}</b>
            </>
          ) : (
            "Chưa có chuyến sắp tới"
          )}
          <span className="float-right font-medium text-ink">{t.price != null ? money(t.price) : "Báo giá"}</span>
        </p>
        <div className="mt-auto flex flex-wrap gap-2">
          <Link href={`/admin/bookings?service=${t.id}`} className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl bg-night px-4 text-sm font-medium text-white hover:bg-ink">
            Xem khách đăng ký
          </Link>
          {editable && (
            <Link href={`/admin/services/${t.id}`} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-medium text-ink hover:border-gold">
              Sửa tour
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
