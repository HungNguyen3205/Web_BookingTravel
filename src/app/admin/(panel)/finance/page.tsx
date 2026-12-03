import type { Metadata } from "next";
import Link from "next/link";
import { Alert, Card, EmptyState, LinkButton, PageHeader, Stat, Table, Td, Th } from "@/components/admin/ui";
import { currentMonth, isMonth, monthExpenses, monthPayments, monthSummary, paymentMethods, shiftMonth } from "@/lib/admin/finance";
import { formatDate, formatDay, money } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Tài chính" };

const monthLabel = (m: string) => `Tháng ${Number(m.slice(5))}/${m.slice(0, 4)}`;

export default async function FinancePage({ searchParams }: PageProps<"/admin/finance">) {
  const user = await requirePage("expenses");
  const sp = await searchParams;
  const month = isMonth(sp.month) ? sp.month : currentMonth();
  const [summary, expenses, payments] = await Promise.all([monthSummary(month), monthExpenses(month), monthPayments(month)]);
  const linkBookings = can(user.role, "bookings");

  return (
    <>
      <PageHeader
        title="Tài chính"
        description={monthLabel(month)}
        actions={
          <>
            <LinkButton href={`?month=${shiftMonth(month, -1)}`} variant="ghost" aria-label="Tháng trước">
              ←
            </LinkButton>
            <form className="flex gap-2">
              <input type="month" name="month" defaultValue={month} aria-label="Chọn tháng" className="rounded-xl border border-line bg-white px-3 py-2 text-sm" />
              <button type="submit" className="rounded-xl border border-line bg-white px-3 text-sm hover:border-gold">
                Xem
              </button>
            </form>
            <LinkButton href={`?month=${shiftMonth(month, 1)}`} variant="ghost" aria-label="Tháng sau">
              →
            </LinkButton>
            <LinkButton href={`/admin/finance/expenses/new?month=${month}`}>+ Thêm khoản chi</LinkButton>
          </>
        }
      />
      {sp.saved && (
        <div className="mb-6">
          <Alert tone="green">Đã lưu khoản chi.</Alert>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Đã thu (VND)" value={money(summary.collected)} hint="Theo ngày thực thu + booking cũ đánh dấu “Đã thu”" tone="gold" />
        <Stat label="Đã thu (USD)" value={`$${summary.collectedUsd.toLocaleString("en-US")}`} hint="Tính riêng, không quy đổi" />
        <Stat label="Chi phí" value={money(summary.cost)} hint={`${expenses.length} khoản chi`} />
        <Stat label="Lợi nhuận (VND)" value={money(summary.profit)} tone={summary.profit >= 0 ? "green" : "red"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Khoản chi">
          {expenses.length === 0 ? (
            <EmptyState>Chưa có khoản chi trong tháng.</EmptyState>
          ) : (
            <Table compact>
              <thead>
                <tr>
                  <Th>Ngày</Th>
                  <Th>Nội dung</Th>
                  <Th className="text-right">Số tiền</Th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((x) => (
                  <tr key={x.id} className="hover:bg-ivory/50">
                    <Td className="whitespace-nowrap">{formatDate(x.spentOn)}</Td>
                    <Td>
                      <Link href={`/admin/finance/expenses/${x.id}`} className="font-medium hover:underline">
                        {x.name}
                      </Link>
                      <p className="text-xs text-muted">
                        {[x.category, x.bookingId].filter(Boolean).join(" · ") || "—"}
                      </p>
                    </Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">{money(x.amount)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card title="Khoản thu">
          {payments.length === 0 ? (
            <EmptyState>Chưa ghi nhận khoản thu nào trong tháng. Ghi khoản thu trong trang chi tiết booking.</EmptyState>
          ) : (
            <Table compact>
              <thead>
                <tr>
                  <Th>Ngày thu</Th>
                  <Th>Booking</Th>
                  <Th className="text-right">Số tiền</Th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-ivory/50">
                    <Td className="whitespace-nowrap">{formatDay(p.paidAt)}</Td>
                    <Td>
                      {linkBookings ? (
                        <Link href={`/admin/bookings/${p.bookingId}`} className="font-mono text-xs font-semibold hover:underline">
                          {p.bookingId}
                        </Link>
                      ) : (
                        <span className="font-mono text-xs font-semibold">{p.bookingId}</span>
                      )}
                      <p className="text-xs text-muted">
                        {p.customerName} · {paymentMethods[p.method as keyof typeof paymentMethods] ?? p.method ?? "—"}
                      </p>
                    </Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">{p.currency === "USD" ? `$${p.amount.toLocaleString("en-US")}` : money(p.amount)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
