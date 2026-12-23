import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { siteImages } from "@/lib/admin/images";
import { requirePage } from "@/lib/auth/dal";
import { SIGNATURE_TOUR_ID } from "@/lib/catalog";
import { categoryOf, daysOf } from "@/lib/tour-catalog";
import { ProgramEditor } from "../program-editor";
import { DeleteService, ItineraryEditor, ServiceForm, type TourKindValue } from "../service-forms";

export const metadata: Metadata = { title: "Sửa tour" };

const KIND = {
  day: { label: "Daily tour", href: "/admin/services?cat=day" },
  multi: { label: "Tour dài ngày", href: "/admin/services?cat=multi" },
  join: { label: "Tour ghép", href: "/admin/join-tours" },
} as const;

/**
 * The tour editor, as numbered steps that depend on the kind of tour, so each thing is edited in exactly one place:
 * - Daily tour: ① info → ② hour-by-hour programme → ③ photos
 * - Tour ghép:  ① info → ② hour-by-hour programme → ③ photos + the printed flyers shown on the Tour ghép page
 * - Tour dài ngày: ① info → ② day-by-day itinerary → ③ photos
 * A tour that already holds the other kind of programme (older data) shows it too.
 */
export default async function ServicePage({ params, searchParams }: PageProps<"/admin/services/[id]">) {
  await requirePage("services");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [[service], days, images] = await Promise.all([
    db.select().from(schema.services).where(eq(schema.services.id, id)),
    db
      .select({ title: schema.itineraryDays.title, titleVi: schema.itineraryDays.titleVi, titleKo: schema.itineraryDays.titleKo, details: schema.itineraryDays.details, detailsVi: schema.itineraryDays.detailsVi, detailsKo: schema.itineraryDays.detailsKo, image: schema.itineraryDays.image })
      .from(schema.itineraryDays)
      .where(eq(schema.itineraryDays.serviceId, id))
      .orderBy(asc(schema.itineraryDays.dayNumber)),
    siteImages(),
  ]);
  if (!service) notFound();

  const isTour = service.type === "tour";
  const kind: TourKindValue = service.joinTour ? "join" : categoryOf(service) === "multi" ? "multi" : "day";
  const length = daysOf(service) ?? 1;
  const name = service.nameVi || service.name;
  const hasSchedule = !!(service.program?.vi?.schedule.length || service.program?.en?.schedule.length);
  const byHour = kind !== "multi";
  // the other kind of programme is shown only when it already holds data
  const extraDays = byHour && days.length > 0;

  return (
    <>
      <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-sm text-muted" aria-label="Vị trí">
        <Link href="/admin/services" className="hover:text-ink">
          Tour
        </Link>
        <span aria-hidden="true">›</span>
        {isTour ? (
          <Link href={KIND[kind].href} className="hover:text-ink">
            {KIND[kind].label}
          </Link>
        ) : (
          <span>Xe / đưa đón</span>
        )}
      </nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">{name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
            <span className="font-mono">{service.id}</span>
            <span className={service.active ? "text-emerald-700" : "text-rose-700"}>{service.active ? "● Đang hiện trên website" : "● Đang ẩn"}</span>
            {service.active && isTour && (
              <a href={kind === "join" ? "/vi/join-tours" : `/vi/tours/${service.id}`} target="_blank" rel="noopener" className="text-ink underline-offset-2 hover:underline">
                Xem trên website ↗
              </a>
            )}
          </p>
        </div>
        <DeleteService id={service.id} name={name} />
      </div>
      {sp.saved && (
        <div className="mb-6">
          <Alert tone="green">Đã lưu — website đã được cập nhật.</Alert>
        </div>
      )}
      <div className="flex flex-col gap-8">
        <ServiceForm values={service} images={images} kind={kind} days={length} />
        {service.id === SIGNATURE_TOUR_ID && <Alert tone="amber">Lịch trình của tour này hiển thị ở mục “Hành trình 5 ngày” trên trang chủ.</Alert>}
        {isTour && byHour && <ProgramEditor serviceId={service.id} initial={service.program} label={name} step={2} schedule flyers={kind === "join"} />}
        {isTour && !byHour && (
          <>
            <ItineraryEditor serviceId={service.id} initial={days} images={images} step={2} />
            {/* one programme editor only (it holds the album too): the hour-by-hour part only if it has data */}
            <ProgramEditor serviceId={service.id} initial={service.program} label={name} step={3} schedule={hasSchedule} flyers={false} />
          </>
        )}
        {!isTour && <ItineraryEditor serviceId={service.id} initial={days} images={images} step={2} title="Lịch trình" unit="Chặng" />}
        {extraDays && <ItineraryEditor serviceId={service.id} initial={days} images={images} step={4} title="Các chặng trong ngày" unit="Chặng" />}
      </div>
    </>
  );
}
