import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/dal";
import { PostForm } from "../post-form";

export const metadata: Metadata = { title: "Viết bài mới" };

export default async function NewPostPage() {
  await requirePage("content");
  return (
    <>
      <PageHeader title="Viết bài mới" />
      <PostForm values={{ slug: "", title: "", titleVi: "", titleKo: null, excerpt: null, excerptVi: null, excerptKo: null, body: "", bodyVi: "", bodyKo: null, cover: null, photos: [], fbUrl: null, published: false }} />
    </>
  );
}
