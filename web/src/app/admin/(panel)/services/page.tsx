import type { Metadata } from "next";
import { TourCard } from "@/components/admin/tour-card";
import { Alert, Card, EmptyState, HeroButton, TravelHero } from "@/components/admin/ui";
import { tourBoard } from "@/lib/admin/bookings";
import { requirePage } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Tour" };

export default async function ServicesPage({ searchParams }: PageProps<"/admin/services">) {
  await requirePage("services");
  const sp = await searchParams;
  const { rows } = await tourBoard();
  const tours = rows.filter((r) => r.type === "tour");
  const cars = rows.filter((r) => r.type !== "tour");

  return (
    <>
      <TravelHero
        image="places/ba-na-hills.jpg"
        eyebrow="Tour & dịch vụ"
        title="Những hành trình bạn đang bán"
        description="Tạo tour mới, sửa giá và lịch trình. Thay đổi hiển thị ngay trên website cả 3 ngôn ngữ."
        actions={<HeroButton href="/admin/services/new">+ Tạo tour mới</HeroButton>}
      />
      {(sp.deleted || sp.saved) && (
        <div className="mb-6">
          <Alert tone="green">{sp.deleted ? "Đã xóa tour." : "Đã lưu tour."}</Alert>
        </div>
      )}
      {rows.length === 0 ? (
        <Card>
          <EmptyState>Chưa có tour nào. Bấm “Tạo tour mới” để bắt đầu.</EmptyState>
        </Card>
      ) : (
        <>
          {[
            ["Tour", tours],
            ["Xe riêng & đưa đón", cars],
          ].map(([title, list]) =>
            (list as typeof rows).length ? (
              <section key={title as string} className="mb-10">
                <h2 className="mb-4 text-xl font-semibold text-ink">
                  {title as string} <span className="text-sm font-normal text-muted">· {(list as typeof rows).length}</span>
                </h2>
                <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
                  {(list as typeof rows).map((t, i) => (
                    <TourCard key={t.id} tour={t} index={i} editable />
                  ))}
                </div>
              </section>
            ) : null,
          )}
        </>
      )}
    </>
  );
}
