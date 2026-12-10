import { asc, desc } from "drizzle-orm";
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { GalleryManager } from "./gallery-manager";

export const metadata: Metadata = { title: "Thư viện ảnh" };

export default async function GalleryAdmin() {
  await requirePage("content");
  const g = schema.galleryPhotos;
  const rows = await db
    .select({ id: g.id, src: g.src, category: g.category, caption: g.caption, captionVi: g.captionVi, captionKo: g.captionKo })
    .from(g)
    .orderBy(asc(g.sortOrder), desc(g.id));
  return (
    <>
      <PageHeader title="Thư viện ảnh" description={`${rows.length} ảnh trên trang “Hình ảnh” của website. Ảnh tour đổi ở mục Tour; ảnh điểm đến đổi ở mục Điểm đến.`} />
      <GalleryManager rows={rows} />
    </>
  );
}
