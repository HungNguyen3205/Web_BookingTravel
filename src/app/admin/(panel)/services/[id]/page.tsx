import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert, PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { siteImages } from "@/lib/admin/images";
import { requirePage } from "@/lib/auth/dal";
import { SIGNATURE_TOUR_ID } from "@/lib/catalog";
import { ProgramEditor } from "../program-editor";
import { DeleteService, ItineraryEditor, ServiceForm } from "../service-forms";

export const metadata: Metadata = { title: "Dịch vụ" };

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

  return (
    <>
      <PageHeader title={service.nameVi} description={<span className="font-mono">{service.id}</span>} actions={<DeleteService id={service.id} name={service.nameVi} />} />
      {sp.saved && (
        <div className="mb-6">
          <Alert tone="green">Đã lưu dịch vụ — website đã được cập nhật.</Alert>
        </div>
      )}
      <div className="flex flex-col gap-8">
        <ServiceForm values={service} images={images} />
        {service.id === SIGNATURE_TOUR_ID && (
          <Alert tone="amber">Lịch trình của tour này hiển thị ở mục “Hành trình 5 ngày” trên trang chủ.</Alert>
        )}
        {service.type === "tour" && <ProgramEditor serviceId={service.id} initial={service.program} label={service.nameVi || service.name} />}
        <ItineraryEditor serviceId={service.id} initial={days} images={images} />
      </div>
    </>
  );
}
