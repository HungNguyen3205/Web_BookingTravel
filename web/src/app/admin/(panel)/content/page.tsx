import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert, Badge, Card, EmptyState, LinkButton, PageHeader, Table, Td, Th } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { formatDateTime } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Nội dung website" };

export default async function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  await requirePage("content");
  const sp = await searchParams;
  const rows = await db.select().from(schema.contentBlocks).orderBy(asc(schema.contentBlocks.sortOrder), asc(schema.contentBlocks.createdAt));
  return (
    <>
      <PageHeader
        title="Nội dung website"
        description="Các mục thông tin thêm (FAQ, chính sách hủy, lưu ý…) hiển thị cuối trang chủ."
        actions={<LinkButton href="/admin/content/new">+ Thêm mục</LinkButton>}
      />
      {(sp.saved || sp.deleted) && (
        <div className="mb-6">
          <Alert tone="green">{sp.saved ? "Đã lưu — website đã được cập nhật." : "Đã xóa mục nội dung."}</Alert>
        </div>
      )}
      <Card>
        {rows.length === 0 ? (
          <EmptyState>Chưa có mục nội dung nào.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>#</Th>
                <Th>Tiêu đề</Th>
                <Th>Trạng thái</Th>
                <Th>Cập nhật</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-ivory/50">
                  <Td className="tabular-nums text-muted">{c.sortOrder}</Td>
                  <Td>
                    <Link href={`/admin/content/${c.id}`} className="font-medium hover:underline">
                      {c.titleVi || c.title}
                    </Link>
                    <p className="line-clamp-1 text-xs text-muted">{c.bodyVi || c.body}</p>
                  </Td>
                  <Td>{c.published ? <Badge tone="green">Đã xuất bản</Badge> : <Badge>Bản nháp</Badge>}</Td>
                  <Td className="whitespace-nowrap text-muted">{formatDateTime(c.updatedAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
