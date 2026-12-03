import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/dal";
import { BlockForm } from "../content-forms";

export const metadata: Metadata = { title: "Thêm nội dung" };

export default async function NewBlockPage() {
  await requirePage("content");
  return (
    <>
      <PageHeader title="Thêm mục nội dung" />
      <BlockForm values={{ title: "", titleVi: null, body: "", bodyVi: null, published: false, sortOrder: 0 }} />
    </>
  );
}
