import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/dal";
import { CustomerForm } from "../customer-form";

export const metadata: Metadata = { title: "Thêm khách hàng" };

export default async function NewCustomerPage() {
  await requirePage("customers");
  return (
    <>
      <PageHeader title="Thêm khách hàng" />
      <CustomerForm values={{ name: "", contact: null, email: null, phone: null, nationality: null, language: null, source: null, notes: null }} />
    </>
  );
}
