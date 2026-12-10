import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge } from "@/components/admin/badges";
import { Button, Card, EmptyState, Input, LinkButton, PageHeader, Select, Table, Td, Th, TravelHero } from "@/components/admin/ui";
import { serviceImage } from "@/lib/views";
import { filtersFrom, listBookings, tourBoard } from "@/lib/admin/bookings";
import { bookingStatus, formatDate, money, paymentStatus, sourceLabel } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Khách đăng ký" };

const PAY_DOT = { unpaid: "bg-rose-500", partial: "bg-amber-500", paid: "bg-emerald-500" } as const;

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
            <colgroup>
              <col className="w-[26%]" />
              <col />
              <col className="w-[17%]" />
              <col className="w-[19%]" />
              <col className="w-[13%]" />
            </colgroup>
            <thead>
              <tr>
                <Th className="pl-6">Khách</Th>
                <Th>Dịch vụ</Th>
                <Th>Ngày đi</Th>
                <Th>Trạng thái</Th>
                <Th className="pr-6 text-right">Giá</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                // A quick-consult request carries placeholder guests/car and no price yet: don't show them as facts.
                const callback = b.source === "callback";
                const phone = /^[+\d][\d\s.-]{6,}$/.test(b.contact ?? "") ? b.contact : null;
                return (
                  <tr key={b.id} className="group relative transition-colors hover:bg-ivory/60 [&:last-child>td]:border-b-0">
                    <Td className="pl-6 align-middle">
                      {/* the name is the link; its ::after covers the row, so the whole row opens the booking */}
                      <Link
                        href={`/admin/bookings/${b.id}`}
                        className="text-[15px] font-semibold text-ink underline-offset-2 after:absolute after:inset-0 group-hover:underline"
                      >
                        {b.customerName}
                      </Link>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <span className="rounded-md bg-ivory px-1.5 py-0.5 font-mono text-[11px] tracking-tight text-ink/70 ring-1 ring-inset ring-line">{b.id}</span>
                        {phone ? (
                          <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="relative z-10 tabular-nums hover:text-ink hover:underline">
                            {phone}
                          </a>
                        ) : (
                          <span className="break-all">{b.contact}</span>
                        )}
                      </p>
                    </Td>
                    <Td className="align-middle">
                      <p className="font-medium text-ink">{b.serviceName}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {callback ? sourceLabel(b.source) : `${b.guests} khách · xe ${b.vehicleSeats} chỗ · ${sourceLabel(b.source)}`}
                      </p>
                    </Td>
                    <Td className="align-middle">
                      <p className="whitespace-nowrap tabular-nums">{formatDate(b.travelDate)}</p>
                      <p className="mt-0.5 text-xs text-muted">{b.pickupTime ?? "Chưa có giờ"}</p>
                    </Td>
                    <Td className="align-middle">
                      {/* one pill for where the booking stands; payment is a quiet line below, and only once there is a price to collect */}
                      <div className="flex flex-col items-start gap-1.5">
                        <BookingStatusBadge status={b.status} />
                        {Number(b.amount ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap pl-1 text-xs text-muted">
                            <i className={`h-1.5 w-1.5 rounded-full ${PAY_DOT[b.paymentStatus]}`} aria-hidden="true" />
                            {paymentStatus[b.paymentStatus].label}
                          </span>
                        )}
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap pr-6 text-right align-middle">
                      {Number(b.amount ?? 0) > 0 ? (
                        <span className="font-semibold tabular-nums text-ink">{money(b.amount)}</span>
                      ) : (
                        <span className="text-xs text-muted">Chưa báo giá</span>
                      )}
                    </Td>
                  </tr>
                );
              })}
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
