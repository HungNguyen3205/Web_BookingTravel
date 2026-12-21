import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { siteImages } from "@/lib/admin/images";
import { requirePage } from "@/lib/auth/dal";
import { ServiceForm } from "../service-forms";

export const metadata: Metadata = { title: "Thêm dịch vụ" };

export default async function NewServicePage() {
  await requirePage("services");
  const images = await siteImages();
  return (
    <>
      <PageHeader title="Thêm dịch vụ" />
      <ServiceForm
        images={images}
        values={{ type: "tour", name: "", nameVi: "", nameKo: null, duration: null, durationVi: null, durationKo: null, description: null, descriptionVi: null, descriptionKo: null, image: null, days: null, price: null, active: true, featured: false, joinTour: false, sortOrder: 100 }}
      />
    </>
  );
}
