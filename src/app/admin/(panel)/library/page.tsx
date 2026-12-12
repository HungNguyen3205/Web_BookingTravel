import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/media-library";
import { PageHeader } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Kho ảnh & video" };

/** Every photo and clip stored in the database, with tags. The list itself loads from /api/admin/library. */
export default async function LibraryAdmin() {
  await requirePage("content");
  return (
    <>
      <PageHeader
        title="Kho ảnh & video"
        description="Mọi ảnh và video đã tải lên website. Gắn thẻ để lọc nhanh; khi thêm ảnh ở Tour, Blog, Điểm đến… bấm “📚 Chọn từ kho” để dùng lại."
      />
      <MediaLibrary mode="manage" />
    </>
  );
}
