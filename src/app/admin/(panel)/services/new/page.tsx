import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { siteImages } from "@/lib/admin/images";
import { requirePage } from "@/lib/auth/dal";
import { ServiceForm } from "../service-forms";

export const metadata: Metadata = { title: "Thêm dịch vụ" };

export default async function NewServicePage({ searchParams }: PageProps<"/admin/services/new">) {
  await requirePage("services");
  // "+ Tạo tour ghép mới" on Admin → Tour ghép opens this form with "Có tour ghép" ticked
  const sp = await searchParams;
  const join = sp.join === "1";
  // "+ Tạo tour mới" on Tour dài ngày / Daily tour presets the length
  const days = sp.days === "1" ? 1 : sp.days === "2" ? 2 : join ? 1 : null;
  const images = await siteImages();
  return (
    <>
      <PageHeader title={join ? "Tạo tour ghép mới" : days === 1 ? "Tạo daily tour mới" : days ? "Tạo tour dài ngày mới" : "Tạo tour mới"} description="Chỉ cần chọn loại tour và nhập tên là tạo được — lịch trình, hình ảnh thêm ở bước sau." />
      <ServiceForm
        images={images}
        kind={join ? "join" : days && days > 1 ? "multi" : "day"}
        days={days ?? 1}
        values={{ type: "tour", name: "", nameVi: "", nameKo: null, duration: null, durationVi: null, durationKo: null, description: null, descriptionVi: null, descriptionKo: null, image: null, days, price: null, active: true, featured: false, joinTour: join, sortOrder: 100 }}
      />
    </>
  );
}
