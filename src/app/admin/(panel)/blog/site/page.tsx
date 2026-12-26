import type { Metadata } from "next";
import { BrandForm } from "@/components/blog/admin/settings";
import { StudioShell } from "@/components/blog/admin/shell";
import { getBrand } from "@/lib/blog/sites";

export const metadata: Metadata = { title: "Thương hiệu website" };

export default function BrandPage() {
  return (
    <StudioShell perm="manage">
      {async ({ current: { site } }) => <BrandForm key={site.id} siteId={site.id} brand={await getBrand(site.id)} site={{ name: site.name, baseUrl: site.baseUrl, articlePath: site.articlePath, categories: site.categories, isHome: site.isHome }} />}
    </StudioShell>
  );
}
