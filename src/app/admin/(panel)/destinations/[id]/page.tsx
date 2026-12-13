import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, inArray } from "drizzle-orm";
import { Alert, Card } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { mediaSrc } from "@/lib/media-url";
import { AddSpot, DeleteSpot, DestinationForm, PhotoSlot, SpotForm } from "../guide-forms";

export const metadata: Metadata = { title: "Sửa điểm đến" };

export default async function DestinationEdit({ params, searchParams }: PageProps<"/admin/destinations/[id]">) {
  await requirePage("content");
  const { id } = await params;
  const sp = await searchParams;
  const [dest] = await db.select().from(schema.destinations).where(eq(schema.destinations.id, id));
  if (!dest) notFound();
  const spots = await db.select().from(schema.destinationSpots).where(eq(schema.destinationSpots.destinationId, id)).orderBy(asc(schema.destinationSpots.sortOrder));
  const ids = [dest.artId, dest.artMobileId, ...spots.map((s) => s.mediaId)].filter((x): x is string => !!x);
  const slugs = new Map(
    (ids.length ? await db.select({ id: schema.media.id, slug: schema.media.slug }).from(schema.media).where(inArray(schema.media.id, ids)) : []).map((m) => [m.id, m.slug]),
  );
  const src = (mid: string | null) => (mid && slugs.get(mid) ? mediaSrc({ id: mid, slug: slugs.get(mid)! }, "sm") : null);
  const { artId, artMobileId, artHasTitle, active, sortOrder, updatedAt: _u, ...text } = dest; // eslint-disable-line @typescript-eslint/no-unused-vars

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin/destinations" className="text-sm text-muted hover:text-ink">
            ← Điểm đến
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-ink">{dest.nameVi}</h1>
        </div>
        <a href={`/en/destinations/${id}`} target="_blank" rel="noopener" className="text-sm font-medium text-ink underline">
          Xem trên website ↗
        </a>
      </div>
      {sp.deleted && <Alert tone="green">Đã xóa địa danh.</Alert>}

      <div className="grid gap-6 lg:grid-cols-[minmax(260px,340px)_1fr]">
        <Card title="Ảnh nghệ thuật (trang chủ & đầu trang)">
          <div className="p-5">
            <PhotoSlot target="art" id={id} src={src(artId)} label={dest.nameVi} />
            <p className="mt-3 text-xs text-muted">Nên dùng ảnh ngang 4:3, rộng ≥ 2000px. Chưa có ảnh thì website dùng ảnh địa danh đầu tiên và in tên điểm đến lên ảnh.</p>
          </div>
        </Card>
        <Card title="Ảnh dọc cho điện thoại (trang chủ)">
          <div className="p-5">
            <PhotoSlot target="art-mobile" id={id} src={src(artMobileId)} label={`${dest.nameVi} · điện thoại`} />
            <p className="mt-3 text-xs text-muted">
              Ảnh dọc 9:16 (1080 × 1920px): tên địa danh ở khoảng ⅓ phía trên, phần dưới tối dần sang xanh navy để đặt chữ. Có ảnh này thì điện thoại hiện ảnh phủ kín màn hình; chưa có thì dùng ảnh ngang ở trên.
            </p>
          </div>
        </Card>
        <DestinationForm values={text} artHasTitle={artHasTitle} active={active} sortOrder={sortOrder} />
      </div>

      <h2 className="mt-4 text-xl font-semibold text-ink">Các địa danh trên hành trình ({spots.length})</h2>
      {spots.map((s, i) => {
        const { mediaId, sortOrder: order, destinationId: _d, updatedAt: _t, id: spotId, ...fields } = s; // eslint-disable-line @typescript-eslint/no-unused-vars
        return (
          <section key={spotId} id={`spot-${spotId}`} className="scroll-mt-24">
            <Card title={`${String(i + 1).padStart(2, "0")} · ${s.nameVi}`} actions={<DeleteSpot id={String(spotId)} name={s.nameVi} />}>
              <div className="grid gap-6 p-5 lg:grid-cols-[minmax(240px,300px)_1fr]">
                <PhotoSlot target="spot" id={String(spotId)} src={src(mediaId)} label={s.nameVi} />
                <SpotForm values={{ ...fields, id: String(spotId) }} sortOrder={order} />
              </div>
            </Card>
          </section>
        );
      })}
      <AddSpot destinationId={id} />
    </div>
  );
}
