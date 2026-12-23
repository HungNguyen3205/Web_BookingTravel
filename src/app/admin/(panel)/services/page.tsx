import type { Metadata } from "next";
import { Alert, HeroButton, TravelHero } from "@/components/admin/ui";
import { tourBoard } from "@/lib/admin/bookings";
import { requirePage } from "@/lib/auth/dal";
import { serviceImage } from "@/lib/views";
import { TourManager } from "./tour-manager";
import { tourKind, TourTabs, type TourKind } from "./tour-tabs";

export const metadata: Metadata = { title: "Tour" };

const HEROES = {
  all: {
    image: "places/ba-na-hills.jpg",
    eyebrow: "Quản lý tour",
    title: "Tour đang bán trên website",
    description: "Thêm, sửa, xóa tour và chọn tour Best selling cho trang chủ. Mọi thay đổi cập nhật ngay trên website cả 3 ngôn ngữ.",
    cta: "/admin/services/new",
  },
  multi: {
    image: "places/hoi-an-river.jpg",
    eyebrow: "Tour dài ngày",
    title: "Hành trình nhiều ngày",
    description: "Tour từ 2 ngày trở lên, xe riêng + HDV. Bấm “Sửa” để cấu hình thông tin, lịch trình từng ngày và hình ảnh.",
    cta: "/admin/services/new?days=2",
  },
  day: {
    image: "places/ba-na-hills.jpg",
    eyebrow: "Daily tour",
    title: "Tour trong ngày",
    description: "Tour đi về trong ngày, xe riêng + HDV. Bấm “Sửa” để cấu hình chương trình theo giờ, giá trẻ em, album ảnh.",
    cta: "/admin/services/new?days=1",
  },
} as const;

export default async function ServicesPage({ searchParams }: PageProps<"/admin/services">) {
  await requirePage("services");
  const sp = await searchParams;
  const cat = sp.cat === "multi" || sp.cat === "day" ? sp.cat : "all";
  const { rows } = await tourBoard();
  const counts: Record<TourKind, number> = { all: rows.length, multi: 0, day: 0, join: 0 };
  for (const r of rows) {
    const k = tourKind(r);
    if (k) counts[k]++;
  }
  // tours first, then the (hidden) car / transfer products
  const listed = cat === "all" ? rows : rows.filter((r) => tourKind(r) === cat);
  const sorted = [...listed.filter((r) => r.type === "tour"), ...listed.filter((r) => r.type !== "tour")];
  const hero = HEROES[cat];

  return (
    <>
      <TravelHero
        image={hero.image}
        eyebrow={hero.eyebrow}
        title={hero.title}
        description={hero.description}
        actions={<HeroButton href={hero.cta}>+ Tạo tour mới</HeroButton>}
      />
      <TourTabs current={cat} counts={counts} />
      {(sp.deleted || sp.saved) && (
        <div className="mb-6">
          <Alert tone="green">{sp.deleted ? "Đã xóa tour." : "Đã lưu tour."}</Alert>
        </div>
      )}
      <TourManager key={cat} rows={sorted.map((r) => ({ ...r, photo: serviceImage(r.id, r.image), kind: tourKind(r) as "multi" | "day" | "join" | null }))} newHref={hero.cta} />
    </>
  );
}
