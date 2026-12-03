import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { defaultSettings } from "@/db/seed-data";
import { requirePage } from "@/lib/auth/dal";
import { SettingsForm } from "../content/content-forms";

export const metadata: Metadata = { title: "Cài đặt website" };

export default async function SettingsPage() {
  await requirePage("settings");
  const [row] = await db.select().from(schema.siteSettings).where(eq(schema.siteSettings.id, "site"));
  const s = row ?? defaultSettings;
  return (
    <>
      <PageHeader title="Cài đặt website" description="Thông tin liên hệ và nội dung phần đầu trang chủ." />
      <SettingsForm
        values={{
          brand: s.brand,
          phone: s.phone,
          whatsapp: s.whatsapp,
          zalo: s.zalo ?? null,
          contact: s.contact ?? null,
          hero: s.hero,
          heroVi: s.heroVi,
          description: s.description,
          descriptionVi: s.descriptionVi,
        }}
      />
    </>
  );
}
