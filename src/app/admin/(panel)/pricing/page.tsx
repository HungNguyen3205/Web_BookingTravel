import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert, Card, EmptyState, LinkButton, PageHeader, Table, Td, Th } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Bảng giá" };

const fmt = (amount: number, currency: string) => (currency === "USD" ? `$${amount.toLocaleString("en-US")}` : `${amount.toLocaleString("vi-VN")} đ`);

export default async function PricingPage({ searchParams }: PageProps<"/admin/pricing">) {
  await requirePage("pricing");
  const sp = await searchParams;
  const rows = await db
    .select({
      id: schema.pricing.id,
      name: schema.pricing.name,
      route: schema.pricing.route,
      vehicleSeats: schema.pricing.vehicleSeats,
      amount: schema.pricing.amount,
      currency: schema.pricing.currency,
      notes: schema.pricing.notes,
      serviceName: schema.services.name,
    })
    .from(schema.pricing)
    .leftJoin(schema.services, eq(schema.services.id, schema.pricing.serviceId))
    .orderBy(asc(schema.services.sortOrder), asc(schema.pricing.vehicleSeats), asc(schema.pricing.name));

  return (
    <>
      <PageHeader
        title="Bảng giá"
        description="Giá tham khảo nội bộ để báo giá. Giá chốt của từng booking nhập trong booking."
        actions={<LinkButton href="/admin/pricing/new">+ Thêm giá</LinkButton>}
      />
      {(sp.saved || sp.deleted) && (
        <div className="mb-6">
          <Alert tone="green">{sp.saved ? "Đã lưu bảng giá." : "Đã xóa bảng giá."}</Alert>
        </div>
      )}
      <Card>
        {rows.length === 0 ? (
          <EmptyState>Chưa có bảng giá nào.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Tên</Th>
                <Th>Dịch vụ / tuyến</Th>
                <Th>Loại xe</Th>
                <Th className="text-right">Giá</Th>
                <Th>Điều kiện</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-ivory/50">
                  <Td>
                    <Link href={`/admin/pricing/${p.id}`} className="font-medium hover:underline">
                      {p.name}
                    </Link>
                  </Td>
                  <Td>
                    {p.serviceName ?? "—"}
                    {p.route && <p className="text-xs text-muted">{p.route}</p>}
                  </Td>
                  <Td>{p.vehicleSeats ? `${p.vehicleSeats} chỗ` : "Mọi loại"}</Td>
                  <Td className="whitespace-nowrap text-right font-medium tabular-nums">{fmt(p.amount, p.currency)}</Td>
                  <Td className="max-w-xs text-xs text-muted">{p.notes ?? "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
