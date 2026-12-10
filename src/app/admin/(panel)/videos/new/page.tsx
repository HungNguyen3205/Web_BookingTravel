import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { VideoForm } from "../video-form";

export const metadata: Metadata = { title: "Thêm video" };

export default async function NewVideoPage() {
  await requirePage("content");
  const tours = await db.select({ id: schema.services.id, name: schema.services.nameVi }).from(schema.services).where(eq(schema.services.type, "tour")).orderBy(asc(schema.services.sortOrder));
  return (
    <>
      <PageHeader title="Thêm video" description="Tải file MP4 dọc lên, hoặc dán link YouTube / Facebook." />
      <VideoForm
        tours={tours}
        values={{ src: null, youtube: null, facebook: null, poster: null, title: "", titleVi: "", titleKo: null, place: null, placeVi: null, placeKo: null, serviceId: null, active: true, sortOrder: 100 }}
      />
    </>
  );
}
