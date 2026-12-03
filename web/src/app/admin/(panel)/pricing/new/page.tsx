import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { PricingForm } from "../pricing-form";

export const metadata: Metadata = { title: "Thêm giá" };

export default async function NewPricingPage() {
  await requirePage("pricing");
  const services = await db.select({ id: schema.services.id, name: schema.services.name }).from(schema.services).orderBy(asc(schema.services.sortOrder));
  return (
    <>
      <PageHeader title="Thêm giá" />
      <PricingForm services={services} values={{ name: "", serviceId: null, route: null, vehicleSeats: null, amount: 0, currency: "VND", notes: null }} />
    </>
  );
}
