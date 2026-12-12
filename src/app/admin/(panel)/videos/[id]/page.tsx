import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { DeleteVideo, VideoForm } from "../video-form";

export const metadata: Metadata = { title: "Sửa video" };

export default async function VideoPage({ params }: PageProps<"/admin/videos/[id]">) {
  await requirePage("content");
  const { id } = await params;
  const [video] = await db.select().from(schema.videos).where(eq(schema.videos.id, id));
  if (!video) notFound();
  const tours = await db.select({ id: schema.services.id, name: schema.services.nameVi }).from(schema.services).where(eq(schema.services.type, "tour")).orderBy(asc(schema.services.sortOrder));
  return (
    <>
      <PageHeader title={video.titleVi || "Video chưa có tiêu đề"} description="Sửa video" actions={<DeleteVideo id={video.id} name={video.titleVi || "này"} />} />
      <VideoForm tours={tours} values={video} />
    </>
  );
}
