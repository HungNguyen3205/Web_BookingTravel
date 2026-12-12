import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { VideoManager } from "./video-manager";

export const metadata: Metadata = { title: "Video" };

/** The vertical clips of "Xem hành trình" on the home page and /videos: add many at once, order them, hide or remove. */
export default async function VideosPage() {
  await requirePage("content");
  const v = schema.videos;
  const rows = await db
    .select({ id: v.id, src: v.src, youtube: v.youtube, facebook: v.facebook, poster: v.poster, title: v.title, titleVi: v.titleVi, active: v.active })
    .from(v)
    .orderBy(asc(v.sortOrder), asc(v.createdAt));
  return (
    <>
      <PageHeader title="Video" description="Các video dọc ở mục “Xem hành trình” trên trang chủ và trang /videos. Tải nhiều video một lúc, kéo thả để sắp thứ tự." />
      <VideoManager rows={rows} />
    </>
  );
}
