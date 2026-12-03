import { and, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingStatusBadge, PaymentBadge } from "@/components/admin/badges";
import { Alert, Card, PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { bookingOptions, getBooking } from "@/lib/admin/bookings";
import { bookingPayments, paymentMethods } from "@/lib/admin/finance";
import { formatDateTime, formatDay, money, sourceLabel } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { todayInVietnam } from "@/lib/booking";
import { DeletePaymentButton, PaymentForm } from "../../finance/finance-forms";
import { BookingForm } from "../booking-form";

export const metadata: Metadata = { title: "Chi tiết booking" };

const actionLabels: Record<string, string> = {
  create: "Tạo booking",
  update: "Cập nhật",
  assign: "Điều phối",
  payment: "Ghi khoản thu",
  payment_delete: "Xóa khoản thu",
};
const showMoney = (amount: number, currency: string) => (currency === "USD" ? `$${amount.toLocaleString("en-US")}` : money(amount));

export default async function BookingPage({ params, searchParams }: PageProps<"/admin/bookings/[id]">) {
  const user = await requirePage("bookings");
  const finance = can(user.role, "expenses");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [booking, options] = await Promise.all([getBooking(decodeURIComponent(id)), bookingOptions()]);
  if (!booking) notFound();

  const history = await db
    .select({ action: schema.auditLogs.action, data: schema.auditLogs.data, at: schema.auditLogs.createdAt, user: schema.users.username })
    .from(schema.auditLogs)
    .leftJoin(schema.users, eq(schema.users.id, schema.auditLogs.userId))
    .where(and(eq(schema.auditLogs.entity, "booking"), eq(schema.auditLogs.entityId, booking.id)))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(15);

  const [payments, costs] = finance
    ? await Promise.all([
        bookingPayments(booking.id),
        db.select({ amount: schema.expenses.amount }).from(schema.expenses).where(eq(schema.expenses.bookingId, booking.id)),
      ])
    : [[], []];
  const paidVnd = payments.filter((p) => p.currency === "VND").reduce((s, p) => s + p.amount, 0);
  const tripCost = costs.reduce((s, c) => s + c.amount, 0);

  return (
    <>
      <PageHeader
        title={booking.id}
        description={
          <>
            {booking.customerName} · {booking.serviceName} · nhận qua {sourceLabel(booking.source)} lúc {formatDateTime(booking.createdAt)}
          </>
        }
        actions={
          <>
            <BookingStatusBadge status={booking.status} />
            <PaymentBadge status={booking.paymentStatus} />
          </>
        }
      />
      {sp.saved === "1" && (
        <div className="mb-6">
          <Alert tone="green">Đã lưu booking.</Alert>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <BookingForm
          options={options}
          values={{
            id: booking.id,
            serviceId: booking.serviceId ?? "",
            customerName: booking.customerName,
            contact: booking.contact,
            nationality: booking.nationality,
            travelDate: booking.travelDate,
            pickupTime: booking.pickupTime,
            guests: booking.guests,
            vehicleSeats: booking.vehicleSeats,
            pickup: booking.pickup,
            destination: booking.destination,
            notes: booking.notes,
            source: booking.source,
            status: booking.status,
            paymentStatus: booking.paymentStatus,
            amount: booking.amount,
          }}
        />
        <div className="flex flex-col gap-6 self-start">
          {finance && (
            <Card title="Thanh toán">
              <dl className="grid grid-cols-2 gap-3 px-5 py-4 text-sm">
                <dt className="text-muted">Giá chốt</dt>
                <dd className="text-right font-medium tabular-nums">{money(booking.amount)}</dd>
                <dt className="text-muted">Đã thu (VND)</dt>
                <dd className="text-right font-medium tabular-nums text-emerald-700">{money(paidVnd)}</dd>
                <dt className="text-muted">Còn lại</dt>
                <dd className={`text-right font-medium tabular-nums ${booking.amount - paidVnd > 0 ? "text-rose-700" : ""}`}>
                  {money(Math.max(0, booking.amount - paidVnd))}
                </dd>
                <dt className="text-muted">
                  Chi phí chuyến{" "}
                  <Link href={`/admin/finance/expenses/new?booking=${booking.id}`} className="text-xs underline-offset-2 hover:underline">
                    (+ thêm)
                  </Link>
                </dt>
                <dd className="text-right tabular-nums">{money(tripCost)}</dd>
              </dl>
              {payments.length > 0 && (
                <ul className="divide-y divide-line/70 border-t border-line">
                  {payments.map((p) => (
                    <li key={p.id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm">
                      <div>
                        <p className="font-medium tabular-nums">{showMoney(p.amount, p.currency)}</p>
                        <p className="text-xs text-muted">
                          {formatDay(p.paidAt)} · {paymentMethods[p.method as keyof typeof paymentMethods] ?? p.method} · {p.by ?? "—"}
                        </p>
                        {p.note && <p className="text-xs text-muted">{p.note}</p>}
                      </div>
                      <DeletePaymentButton id={p.id} />
                    </li>
                  ))}
                </ul>
              )}
              <PaymentForm bookingId={booking.id} today={todayInVietnam()} methods={paymentMethods} />
            </Card>
          )}
        <Card title="Lịch sử thay đổi">
          {history.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">Chưa có thay đổi nào từ nhân viên.</p>
          ) : (
            <ol className="divide-y divide-line/70">
              {history.map((h, i) => (
                <li key={i} className="px-5 py-3 text-sm">
                  <p className="font-medium">{actionLabels[h.action] ?? h.action}</p>
                  <p className="text-xs text-muted">
                    {h.user ?? "—"} · {formatDateTime(h.at)}
                  </p>
                  {h.action === "update" && h.data !== null && typeof h.data === "object" ? (
                    <p className="mt-1 text-xs text-muted">Đổi: {Object.keys(h.data as object).join(", ") || "—"}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </Card>
        </div>
      </div>
    </>
  );
}
