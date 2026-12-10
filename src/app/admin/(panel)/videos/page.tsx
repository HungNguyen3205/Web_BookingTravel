import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert, Badge, Card, EmptyState, LinkButton, PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { imgPath } from "@/lib/media-url";

export const metadata: Metadata = { title: "Video" };

export default async function VideosPage({ searchParams }: PageProps<"/admin/videos">) {
  await requirePage("content");
  const sp = await searchParams;
  const v = schema.videos;
  const rows = await db.select().from(v).orderBy(asc(v.sortOrder), asc(v.createdAt));
  return (
    <>
      <PageHeader
        title="Video"
        description="Các video dọc ở mục “Xem hành trình” trên trang chủ và trang /videos. Bấm vào một video để sửa hoặc xóa."
        actions={<LinkButton href="/admin/videos/new">+ Thêm video</LinkButton>}
      />
      {(sp.saved || sp.deleted) && (
        <div className="mb-6">
          <Alert tone="green">{sp.saved ? "Đã lưu — website đã được cập nhật." : "Đã xóa video."}</Alert>
        </div>
      )}
      {rows.length === 0 ? (
        <Card>
          <EmptyState>Chưa có video nào. Bấm “+ Thêm video” để tải video đầu tiên lên.</EmptyState>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {rows.map((r) => {
            const poster = r.poster ? imgPath(r.poster) : r.youtube ? `https://i.ytimg.com/vi/${r.youtube}/hqdefault.jpg` : null;
            const dim = r.active ? "" : "opacity-40";
            return (
              <Link key={r.id} href={`/admin/videos/${r.id}`} className="group">
                <Card className="transition-shadow group-hover:shadow-lg">
                  <div className="relative aspect-[9/14] bg-night/90">
                    {poster ? (
                      // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail
                      <img src={poster} alt="" loading="lazy" className={`h-full w-full object-cover ${dim}`} />
                    ) : r.src ? (
                      <video src={r.src} muted playsInline preload="metadata" className={`h-full w-full object-cover ${dim}`} />
                    ) : null}
                    <span className="absolute left-2 top-2 flex flex-col items-start gap-1">
                      <Badge tone={r.src ? "green" : r.youtube ? "red" : "blue"}>{r.src ? "File MP4" : r.youtube ? "YouTube" : "Facebook"}</Badge>
                      {!r.active && <Badge>Đang ẩn</Badge>}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 p-3">
                    <b className="line-clamp-2 text-sm text-ink">{r.titleVi}</b>
                    <span className="text-xs text-muted">
                      {r.placeVi || r.place || "—"} · #{r.sortOrder}
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
