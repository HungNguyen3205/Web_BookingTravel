import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge, PaymentBadge } from "@/components/admin/badges";
import { Button, Card, EmptyState, Input, LinkButton, PageHeader, Select, Table, Td, Th, TravelHero } from "@/components/admin/ui";
import { serviceImage } from "@/lib/views";
import { filtersFrom, listBookings, tourBoard } from "@/lib/admin/bookings";
import { bookingStatus, formatDate, money, sourceLabel } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Khách đăng ký" };

export default async function BookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  await requirePage("bookings");
  const sp = await searchParams;
  const filters = filtersFrom(sp);
  const [{ rows, total, page, pages }, board] = await Promise.all([listBookings(filters), filters.service ? tourBoard() : null]);
  const tour = board?.rows.find((t) => t.id === filters.service);

  const query = (patch: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (typeof v === "string" || typeof v === "number") if (String(v)) p.set(k, String(v));
    return `?${p}`;
  };
  const exportQuery = query({ page: undefined }).slice(1);

  return (
    <>
      {tour && (
        <TravelHero
          image={serviceImage(tour.id, tour.image)}
          eyebrow="Khách đăng ký tour"
          title={tour.name}
          description={`${tour.registrations} lượt đăng ký · ${tour.guests} khách · ${tour.upcoming} chuyến sắp đi`}
        />
      )}
      <PageHeader
        title={tour ? "Danh sách đăng ký" : "Khách đăng ký"}
        description={`${total.toLocaleString("vi-VN")} lượt phù hợp${tour ? "" : " · bấm vào một tour ở trang Tour để xem riêng tour đó"}`}
        actions={
          <>
            <LinkButton href={`/admin/bookings/export?${exportQuery}`} variant="secondary" prefetch={false}>
              Xuất CSV
            </LinkButton>
            <LinkButton href="/admin/bookings/new">+ Ghi nhận đăng ký</LinkButton>
          </>
        }
      />

      <Card className="mb-6">
        <form className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(170px,1fr)_minmax(150px,1fr)_minmax(150px,1fr)_auto_auto]" role="search">
          <Input name="q" defaultValue={filters.q} placeholder="Mã, tên khách, liên hệ, điểm đón…" aria-label="Tìm kiếm" />
          <Select name="status" defaultValue={filters.status ?? ""} aria-label="Trạng thái">
            <option value="">Mọi trạng thái</option>
            {Object.entries(bookingStatus).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </Select>
          <Input name="from" type="date" defaultValue={filters.from} aria-label="Từ ngày" />
          <Input name="to" type="date" defaultValue={filters.to} aria-label="Đến ngày" />
          {filters.service && <input type="hidden" name="service" value={filters.service} />}
          <div className="flex gap-2">
            <Button type="submit">Lọc</Button>
            <LinkButton href="/admin/bookings" variant="ghost">
              Xóa lọc
            </LinkButton>
          </div>
        </form>
      </Card>

      <Card>
        {rows.length === 0 ? (
          <EmptyState>Không có booking nào phù hợp.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Mã / Khách</Th>
                <Th>Dịch vụ</Th>
                <Th>Ngày đi</Th>
                <Th>Trạng thái</Th>
                <Th className="text-right">Giá</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="hover:bg-ivory/50">
                  <Td>
                    <Link href={`/admin/bookings/${b.id}`} className="font-mono text-xs font-semibold text-ink underline-offset-2 hover:underline">
                      {b.id}
                    </Link>
                    <p className="mt-1 font-medium">{b.customerName}</p>
                    <p className="text-xs text-muted">{b.contact}</p>
                  </Td>
                  <Td>
                    <p>{b.serviceName}</p>
                    <p className="text-xs text-muted">
                      {b.guests} khách · xe {b.vehicleSeats} chỗ · {sourceLabel(b.source)}
                    </p>
                  </Td>
                  <Td>
                    <p className="whitespace-nowrap">{formatDate(b.travelDate)}</p>
                    <p className="text-xs text-muted">{b.pickupTime ?? "Chưa có giờ"}</p>
                  </Td>
                  <Td>
                    <div className="flex flex-col items-start gap-1">
                      <BookingStatusBadge status={b.status} />
                      <PaymentBadge status={b.paymentStatus} />
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap text-right tabular-nums">{money(b.amount)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {pages > 1 && (
          <nav className="flex items-center justify-between gap-3 px-5 py-3 text-sm" aria-label="Phân trang">
            <span className="text-muted">
              Trang {page} / {pages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <LinkButton href={query({ page: page - 1 })} variant="secondary">
                  ← Trước
                </LinkButton>
              )}
              {page < pages && (
                <LinkButton href={query({ page: page + 1 })} variant="secondary">
                  Sau →
                </LinkButton>
              )}
            </div>
          </nav>
        )}
      </Card>
    </>
  );
}
