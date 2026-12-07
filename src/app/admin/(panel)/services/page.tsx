import type { Metadata } from "next";
import { Alert, HeroButton, TravelHero } from "@/components/admin/ui";
import { tourBoard } from "@/lib/admin/bookings";
import { requirePage } from "@/lib/auth/dal";
import { serviceImage } from "@/lib/views";
import { TourManager } from "./tour-manager";

export const metadata: Metadata = { title: "Tour" };

export default async function ServicesPage({ searchParams }: PageProps<"/admin/services">) {
  await requirePage("services");
  const sp = await searchParams;
  const { rows } = await tourBoard();
  // tours first, then the (hidden) car / transfer products
  const sorted = [...rows.filter((r) => r.type === "tour"), ...rows.filter((r) => r.type !== "tour")];

  return (
    <>
      <TravelHero
        image="places/ba-na-hills.jpg"
        eyebrow="Quản lý tour"
        title="Tour đang bán trên website"
        description="Thêm, sửa, xóa tour và chọn tour Best selling cho trang chủ. Mọi thay đổi cập nhật ngay trên website cả 3 ngôn ngữ."
        actions={<HeroButton href="/admin/services/new">+ Tạo tour mới</HeroButton>}
      />
      {(sp.deleted || sp.saved) && (
        <div className="mb-6">
          <Alert tone="green">{sp.deleted ? "Đã xóa tour." : "Đã lưu tour."}</Alert>
        </div>
      )}
      <TourManager rows={sorted.map((r) => ({ ...r, photo: serviceImage(r.id, r.image) }))} />
    </>
  );
}
