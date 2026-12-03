import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { BlockForm, DeleteBlock } from "../content-forms";

export const metadata: Metadata = { title: "Nội dung" };

export default async function BlockPage({ params }: PageProps<"/admin/content/[id]">) {
  await requirePage("content");
  const { id } = await params;
  const [block] = await db.select().from(schema.contentBlocks).where(eq(schema.contentBlocks.id, id));
  if (!block) notFound();
  return (
    <>
      <PageHeader title={block.titleVi || block.title} actions={<DeleteBlock id={block.id} title={block.title} />} />
      <BlockForm values={block} />
    </>
  );
}
