import type { Metadata } from "next";
import Link from "next/link";
import { Alert, Button, Card, EmptyState, Input, LinkButton, PageHeader, Table, Td, Th } from "@/components/admin/ui";
import { listCustomers } from "@/lib/admin/customers";
import { formatDate, money } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Khách hàng" };

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requirePage("customers");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const { rows, total, pages } = await listCustomers(q, page);
  const link = (p: number) => `?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <>
      <PageHeader title="Khách hàng" description={`${total.toLocaleString("vi-VN")} khách hàng`} actions={<LinkButton href="/admin/customers/new">+ Thêm khách</LinkButton>} />
      {sp.deleted && (
        <div className="mb-6">
          <Alert tone="green">Đã xóa khách hàng.</Alert>
        </div>
      )}
      <Card className="mb-6">
        <form className="flex gap-2 p-4" role="search">
          <Input name="q" defaultValue={q} placeholder="Tên, email, điện thoại, quốc tịch…" aria-label="Tìm khách hàng" />
          <Button type="submit">Tìm</Button>
        </form>
      </Card>
      <Card>
        {rows.length === 0 ? (
          <EmptyState>{q ? "Không tìm thấy khách hàng phù hợp." : "Chưa có khách hàng. Khách sẽ tự được tạo khi có booking."}</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Khách hàng</Th>
                <Th>Quốc tịch</Th>
                <Th className="text-right">Booking</Th>
                <Th className="text-right">Tổng giá trị</Th>
                <Th>Chuyến gần nhất</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-ivory/50">
                  <Td>
                    <Link href={`/admin/customers/${c.id}`} className="font-medium hover:underline">
                      {c.name}
                    </Link>
                    <p className="text-xs text-muted">{c.contact ?? "—"}</p>
                  </Td>
                  <Td>{c.nationality ?? "—"}</Td>
                  <Td className="text-right tabular-nums">{c.bookings}</Td>
                  <Td className="text-right tabular-nums">{money(c.spent)}</Td>
                  <Td>{c.lastTrip ? formatDate(c.lastTrip) : "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {pages > 1 && (
          <nav className="flex items-center justify-between px-5 py-3 text-sm" aria-label="Phân trang">
            <span className="text-muted">
              Trang {page} / {pages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <LinkButton href={link(page - 1)} variant="secondary">
                  ← Trước
                </LinkButton>
              )}
              {page < pages && (
                <LinkButton href={link(page + 1)} variant="secondary">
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
