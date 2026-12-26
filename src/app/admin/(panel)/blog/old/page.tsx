import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert, Badge, Card, EmptyState, LinkButton, PageHeader, Table, Td, Th } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { formatDateTime, formatDay } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";
import { imgPath } from "@/lib/media-url";
import { AddPost } from "./add-post";

export const metadata: Metadata = { title: "Bài viết kiểu cũ" };

export default async function BlogAdmin({ searchParams }: PageProps<"/admin/blog/old">) {
  await requirePage("content");
  const sp = await searchParams;
  const p = schema.posts;
  const rows = await db
    .select({ id: p.id, slug: p.slug, titleVi: p.titleVi, titleKo: p.titleKo, cover: p.cover, published: p.published, publishedAt: p.publishedAt, updatedAt: p.updatedAt })
    .from(p)
    .orderBy(desc(p.createdAt));
  return (
    <>
      <PageHeader
        title="Bài viết kiểu cũ"
        description="Bài ba thứ tiếng, bài lấy từ Facebook hoặc file JSON. Các bài này vẫn hiện chung ở trang /blog. Viết bài mới có ảnh chèn đúng chỗ: dùng Blog Studio."
        actions={
          <LinkButton href="/admin/blog" variant="secondary">
            ← Blog Studio
          </LinkButton>
        }
      />
      {(sp.saved || sp.deleted) && (
        <div className="mb-6">
          <Alert tone="green">{sp.saved ? "Đã lưu bài viết — website đã được cập nhật." : "Đã xóa bài viết."}</Alert>
        </div>
      )}
      <div className="mb-6">
        <AddPost count={rows.length} />
      </div>
      <Card title={`Danh sách bài viết${rows.length ? ` — ${rows.length} bài` : ""}`}>
        {rows.length === 0 ? (
          <EmptyState>Chưa có bài viết nào. Chọn một cách thêm bài ở trên để bắt đầu.</EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="pl-6">Bài viết</Th>
                <Th>Ngôn ngữ</Th>
                <Th>Trạng thái</Th>
                <Th className="pr-6">Cập nhật</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="group relative transition-colors hover:bg-ivory/60 [&:last-child>td]:border-b-0">
                  <Td className="pl-6 align-middle">
                    <div className="flex items-center gap-4">
                      <span className="h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-ivory">
                        {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                        {r.cover && <img src={imgPath(r.cover).replace(/^(\/media\/.+)\.webp$/, "$1.sm.webp")} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      </span>
                      <span>
                        <Link href={`/admin/blog/old/${r.id}`} className="font-semibold text-ink underline-offset-2 after:absolute after:inset-0 group-hover:underline">
                          {r.titleVi}
                        </Link>
                        <span className="mt-0.5 block font-mono text-xs text-muted">/blog/{r.slug}</span>
                      </span>
                    </div>
                  </Td>
                  <Td className="align-middle text-xs text-muted">VI · EN{r.titleKo ? " · KO" : ""}</Td>
                  <Td className="align-middle">
                    {r.published ? <Badge tone="green">Đã đăng{r.publishedAt ? ` · ${formatDay(r.publishedAt)}` : ""}</Badge> : <Badge>Bản nháp</Badge>}
                  </Td>
                  <Td className="whitespace-nowrap pr-6 align-middle text-xs text-muted">{formatDateTime(r.updatedAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
