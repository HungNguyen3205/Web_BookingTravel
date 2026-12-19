import type { Metadata } from "next";
import { LinkButton, PageHeader } from "@/components/admin/ui";
import { getAboutPhotos } from "@/lib/about-photos";
import { requirePage } from "@/lib/auth/dal";
import { mediaSrc } from "@/lib/media-url";
import { HomePhotosForm } from "./home-photos-form";

export const metadata: Metadata = { title: "Ảnh trang chủ" };

export default async function HomePhotosPage() {
  await requirePage("content");
  const photos = await getAboutPhotos();
  return (
    <>
      <PageHeader
        title="Ảnh trang chủ"
        description="4 ảnh ở mục “Tài xế cũng là hướng dẫn viên của bạn”. Bấm vào khung muốn đổi, chọn ảnh mới rồi bấm Lưu."
        actions={
          <LinkButton href="/vi#about" target="_blank" variant="secondary">
            Xem trên web ↗
          </LinkButton>
        }
      />
      <HomePhotosForm initial={photos.map((p) => mediaSrc(p))} />
    </>
  );
}
