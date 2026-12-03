import type { Metadata } from "next";
import Link from "next/link";
import { BookingStatusBadge } from "@/components/admin/badges";
import { TourCard } from "@/components/admin/tour-card";
import { Alert, Card, EmptyState, HeroButton, Ticket, TravelHero } from "@/components/admin/ui";
import { dashboardStats, tourBoard } from "@/lib/admin/bookings";
import { currentMonth, monthSummary } from "@/lib/admin/finance";
import { formatDate, money } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Tổng quan" };

const greeting = () => {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }));
  return h < 11 ? "Chào buổi sáng" : h < 14 ? "Chào buổi trưa" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối";
};

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const user = await requirePage("dashboard");
  const sp = await searchParams;
  const showBookings = can(user.role, "bookings");
  const showTours = can(user.role, "services");
  const showMoney = can(user.role, "expenses");
  const [stats, board, finance] = await Promise.all([
    showBookings ? dashboardStats() : null,
    showTours || showBookings ? tourBoard() : null,
    showMoney ? monthSummary(currentMonth()) : null,
  ]);
  const tours = board?.rows.filter((t) => t.active) ?? [];
  const guests = tours.reduce((n, t) => n + t.guests, 0);

  return (
    <>
      <TravelHero
        image="places/hoi-an-river.jpg"
        eyebrow={formatDate(stats?.today ?? board?.today ?? new Date().toISOString().slice(0, 10))}
        title={
          <>
            {greeting()}, <span className="text-gold-light">{user.fullName || user.username}</span>
          </>
        }
        description={
          stats
            ? stats.totals.fresh
              ? `Có ${stats.totals.fresh} yêu cầu mới đang chờ bạn xác nhận. Chúc một ngày nhiều khách!`
              : "Mọi yêu cầu đã được xử lý. Chúc một ngày nhiều chuyến đi đẹp!"
            : "Chúc một ngày làm việc vui vẻ."
        }
        actions={
          <>
            {showTours && <HeroButton href="/admin/services/new">+ Tạo tour mới</HeroButton>}
            {showBookings && (
              <HeroButton href="/admin/bookings/new" light>
                + Ghi nhận khách đăng ký
              </HeroButton>
            )}
            {can(user.role, "users") && (
              <HeroButton href="/admin/users/new" light>
                + Thêm nhân viên tour
              </HeroButton>
            )}
          </>
        }
      />

      {sp.denied && (
        <div className="mb-6">
          <Alert tone="amber">Tài khoản của bạn không có quyền vào mục đó.</Alert>
        </div>
      )}

      {stats && (
        <div className="mb-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <Ticket href="/admin/bookings?status=new" label="Chờ xác nhận" value={stats.totals.fresh} hint="Yêu cầu mới từ website" tone={stats.totals.fresh ? "gold" : "ink"} />
          <Ticket href={`/admin/bookings?from=${stats.today}&to=${stats.today}`} label="Đi tour hôm nay" value={stats.totals.today} hint="Xem các chuyến hôm nay" delay={80} />
          <Ticket href="/admin/bookings" label="Lượt đăng ký" value={stats.totals.all} hint={`${guests} khách trên mọi tour`} delay={160} />
          {finance ? (
            <Ticket label="Lợi nhuận tháng này" value={money(finance.profit)} hint={`Đã thu ${money(finance.collected)}`} tone={finance.profit >= 0 ? "green" : "red"} delay={240} />
          ) : (
            <Ticket label="7 ngày tới" value={stats.upcoming.length} hint="Chuyến sắp khởi hành" delay={240} />
          )}
        </div>
      )}

      {board && (
        <section className="mb-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Tour đang mở</p>
              <h2 className="mt-1 text-2xl font-semibold text-ink">Bao nhiêu người đã đăng ký?</h2>
            </div>
            {showTours && (
              <Link href="/admin/services" className="text-sm font-medium text-muted hover:text-ink">
                Quản lý tour →
              </Link>
            )}
          </div>
          {tours.length === 0 ? (
            <Card>
              <EmptyState>Chưa có tour nào đang mở.</EmptyState>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
              {tours.map((t, i) => (
                <TourCard key={t.id} tour={t} index={i} editable={showTours} />
              ))}
            </div>
          )}
        </section>
      )}

      {stats && (
        <section>
          <div className="mb-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">Lịch khởi hành</p>
            <h2 className="mt-1 text-2xl font-semibold text-ink">7 ngày tới</h2>
          </div>
          {stats.upcoming.length === 0 ? (
            <Card>
              <EmptyState>Không có chuyến nào trong 7 ngày tới.</EmptyState>
            </Card>
          ) : (
            <ol className="relative space-y-3 border-l-2 border-dashed border-line pl-6">
              {stats.upcoming.map((b) => (
                <li key={b.id} className="relative">
                  <span className="absolute -left-[33px] top-5 h-4 w-4 rounded-full border-4 border-ivory bg-gold" aria-hidden="true" />
                  <Link href={`/admin/bookings/${b.id}`} className="adm-lift flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-line bg-paper px-5 py-4 transition-all">
                    <span className="w-28 shrink-0">
                      <b className="block text-ink">{formatDate(b.travelDate)}</b>
                      <small className="text-muted">{b.pickupTime ?? "Chưa có giờ"}</small>
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-ink">{b.customerName}</b>
                      <small className="text-muted">
                        {b.serviceName} · {b.guests} khách
                      </small>
                    </span>
                    <BookingStatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </>
  );
}
