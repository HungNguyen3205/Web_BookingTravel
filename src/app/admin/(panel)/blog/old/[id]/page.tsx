import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LinkButton, PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { ConvertPost } from "@/components/blog/admin/convert-post";
import { DeletePost, PostForm } from "../post-form";

export const metadata: Metadata = { title: "Sửa bài viết" };

export default async function PostPage({ params }: PageProps<"/admin/blog/old/[id]">) {
  await requirePage("content");
  const { id } = await params;
  const [post] = await db.select().from(schema.posts).where(eq(schema.posts.id, id));
  if (!post) notFound();
  return (
    <>
      <PageHeader
        title={post.titleVi}
        description={post.published ? "Đã đăng" : "Bản nháp — khách chưa thấy"}
        actions={
          <>
            {post.published && (
              <LinkButton href={`/vi/blog/${post.slug}`} variant="secondary" target="_blank">
                Xem trên website ↗
              </LinkButton>
            )}
            <ConvertPost id={post.id} hasOtherLanguages={!!(post.body || post.bodyKo)} />
            <DeletePost id={post.id} name={post.titleVi} />
          </>
        }
      />
      <PostForm values={post} />
    </>
  );
}
