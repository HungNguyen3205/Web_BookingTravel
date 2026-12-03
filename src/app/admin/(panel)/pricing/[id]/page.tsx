import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { DeletePricing, PricingForm } from "../pricing-form";

export const metadata: Metadata = { title: "Bảng giá" };

export default async function PricingItemPage({ params }: PageProps<"/admin/pricing/[id]">) {
  await requirePage("pricing");
  const { id } = await params;
  const [[item], services] = await Promise.all([
    db.select().from(schema.pricing).where(eq(schema.pricing.id, id)),
    db.select({ id: schema.services.id, name: schema.services.name }).from(schema.services).orderBy(asc(schema.services.sortOrder)),
  ]);
  if (!item) notFound();
  return (
    <>
      <PageHeader title={item.name} actions={<DeletePricing id={item.id} name={item.name} />} />
      <PricingForm services={services} values={item} />
    </>
  );
}
