import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingStatusBadge, PaymentBadge } from "@/components/admin/badges";
import { Alert, Card, EmptyState, LinkButton, PageHeader } from "@/components/admin/ui";
import { getCustomer } from "@/lib/admin/customers";
import { formatDate, money } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { CustomerForm, DeleteCustomer } from "../customer-form";

export const metadata: Metadata = { title: "Khách hàng" };

export default async function CustomerPage({ params, searchParams }: PageProps<"/admin/customers/[id]">) {
  const user = await requirePage("customers");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const customer = await getCustomer(id);
  if (!customer) notFound();
  const total = customer.trips.filter((t) => t.status !== "cancelled").reduce((s, t) => s + t.amount, 0);
  const linkBookings = can(user.role, "bookings");

  return (
    <>
      <PageHeader
        title={customer.name}
        description={`${customer.trips.length} booking · tổng giá trị ${money(total)}`}
        actions={
          <>
            {linkBookings && <LinkButton href={`/admin/bookings?q=${encodeURIComponent(customer.contact ?? customer.name)}`} variant="secondary">Xem booking</LinkButton>}
            <DeleteCustomer id={customer.id} name={customer.name} />
          </>
        }
      />
      {sp.saved && (
        <div className="mb-6">
          <Alert tone="green">Đã lưu khách hàng.</Alert>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <CustomerForm values={customer} />
        <Card title="Lịch sử booking" className="self-start">
          {customer.trips.length === 0 ? (
            <EmptyState>Chưa có booking.</EmptyState>
          ) : (
            <ol className="divide-y divide-line/70">
              {customer.trips.map((t) => (
                <li key={t.id} className="px-5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{formatDate(t.travelDate)}</span>
                    <span className="tabular-nums">{money(t.amount)}</span>
                  </div>
                  {linkBookings ? (
                    <Link href={`/admin/bookings/${t.id}`} className="text-muted hover:text-ink hover:underline">
                      {t.id} · {t.serviceName}
                    </Link>
                  ) : (
                    <p className="text-muted">
                      {t.id} · {t.serviceName}
                    </p>
                  )}
                  <div className="mt-1 flex gap-1.5">
                    <BookingStatusBadge status={t.status} />
                    <PaymentBadge status={t.paymentStatus} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
