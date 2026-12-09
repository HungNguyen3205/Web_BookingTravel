import type { Metadata } from "next";
import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { Badge, Card } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { mediaSrc } from "@/lib/media-url";
import { BundlePanel } from "./guide-forms";

export const metadata: Metadata = { title: "Điểm đến" };

export default async function DestinationsAdmin() {
  await requirePage("content");
  const { destinations: d, destinationSpots: s, media: m } = schema;
  const rows = await db
    .select({ id: d.id, nameVi: d.nameVi, taglineVi: d.taglineVi, active: d.active, artId: d.artId, artSlug: m.slug })
    .from(d)
    .leftJoin(m, eq(m.id, d.artId))
    .orderBy(asc(d.sortOrder));
  const counts = await db.select({ id: s.destinationId, n: count(), photos: count(s.mediaId) }).from(s).groupBy(s.destinationId);
  const by = new Map(counts.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Điểm đến</h1>
        <p className="mt-1 text-sm text-muted">
          Ảnh nghệ thuật trên trang chủ và trang “có gì nổi bật” của từng điểm đến. Bấm vào một điểm đến để sửa chữ, đổi ảnh, thêm/bớt địa danh.
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {rows.map((r) => {
          const c = by.get(r.id);
          return (
            <Link key={r.id} href={`/admin/destinations/${r.id}`} className="group">
              <Card className="overflow-hidden transition-shadow group-hover:shadow-lg">
                <div className="aspect-[4/3] bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.artId && r.artSlug ? <img src={mediaSrc({ id: r.artId, slug: r.artSlug }, "sm")} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center px-4 text-center text-xs text-muted">Chưa có ảnh nghệ thuật — đang dùng ảnh địa danh đầu tiên</span>}
                </div>
                <div className="flex flex-col gap-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-ink">{r.nameVi}</b>
                    {!r.active && <Badge>Đang ẩn</Badge>}
                  </div>
                  <span className="text-xs text-muted">{r.taglineVi}</span>
                  <span className="text-xs text-muted">
                    {c?.n ?? 0} địa danh · {c?.photos ?? 0} có ảnh
                  </span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
      <BundlePanel />
    </div>
  );
}
