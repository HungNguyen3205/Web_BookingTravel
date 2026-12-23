import { inArray } from "drizzle-orm";
import type { Metadata } from "next";
import { HeroButton, Ticket, TravelHero } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { tourBoard } from "@/lib/admin/bookings";
import { requirePage } from "@/lib/auth/dal";
import { mediaPresent } from "@/lib/media-present";
import type { TourProgram } from "@/lib/tour-program";
import { serviceImage } from "@/lib/views";
import { tourKind, TourTabs, type TourKind } from "../services/tour-tabs";
import { JoinBoard } from "./join-board";

export const metadata: Metadata = { title: "Tour ghép" };

/**
 * Admin → Tour ghép: everything the website's /join-tours page shows, in one place — which tours run as join-in daily
 * tours, whether their printed flyers are in, the order of the flyers, show / hide, and the guests who booked from a flyer.
 * The tour itself (kind, programme, flyers, photos) is edited in one place only: its tour editor (Admin → Tour → Sửa).
 */
export default async function JoinToursAdminPage() {
  await requirePage("services");
  const { rows } = await tourBoard();
  const tours = rows.filter((r) => r.type === "tour");
  const counts: Record<TourKind, number> = { all: rows.length, multi: 0, day: 0, join: 0 };
  for (const r of rows) {
    const k = tourKind(r);
    if (k) counts[k]++;
  }
  const joined = tours.filter((r) => r.joinTour);
  const programs = joined.length
    ? new Map(
        (await db.select({ id: schema.services.id, program: schema.services.program }).from(schema.services).where(inArray(schema.services.id, joined.map((r) => r.id)))).map(
          (r) => [r.id, r.program as TourProgram | null],
        ),
      )
    : new Map<string, TourProgram | null>();
  const present = await mediaPresent(joined.flatMap((r) => [programs.get(r.id)?.flyers?.vi, programs.get(r.id)?.flyers?.en]));

  const items = joined.map((r) => {
    const f = programs.get(r.id)?.flyers;
    const vi = f?.vi ?? "";
    const en = f?.en ?? "";
    return {
      id: r.id,
      name: r.name,
      duration: r.duration,
      active: r.active,
      photo: serviceImage(r.id, r.image),
      vi,
      en,
      viMissing: !!vi && !present(vi),
      enMissing: !!en && !present(en),
      registrations: r.registrations,
      waiting: r.waiting,
      upcoming: r.upcoming,
    };
  });

  const live = items.filter((i) => i.active).length;
  const noFlyer = items.filter((i) => (!i.vi || i.viMissing) && (!i.en || i.enMissing)).length;
  const waiting = items.reduce((n, i) => n + i.waiting, 0);

  return (
    <>
      <TravelHero
        image="places/ba-na-hills.jpg"
        eyebrow="Quản lý tour ghép"
        title="Tour ghép hằng ngày"
        description="Các tour chạy ghép khách lẻ, hiện thành ảnh lịch trình trên trang Tour ghép của website. Khách bấm “Đặt tour” chỉ để lại tên + SĐT."
        actions={
          <>
            <HeroButton href="/admin/services/new?join=1">+ Tạo tour ghép mới</HeroButton>
            <HeroButton href="/vi/join-tours" light>
              Xem trang Tour ghép ↗
            </HeroButton>
          </>
        }
      />
      <TourTabs current="join" counts={counts} />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Ticket label="Tour ghép" value={items.length} hint="Số tour trên trang Tour ghép" />
        <Ticket label="Đang hiển thị" value={live} tone="green" hint="Khách đang thấy trên website" delay={60} />
        <Ticket label="Thiếu ảnh lịch trình" value={noFlyer} tone={noFlyer ? "gold" : "ink"} hint="Hiện tạm ảnh đại diện của tour" delay={120} />
        <Ticket label="Khách đặt chờ gọi lại" value={waiting} tone={waiting ? "red" : "ink"} hint="Yêu cầu mới của các tour ghép" delay={180} />
      </div>
      <JoinBoard items={items} />
    </>
  );
}
