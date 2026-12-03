import type { MetadataRoute } from "next";
import { defaultServices } from "@/db/seed-data";
import { locales } from "@/lib/i18n";
import { pages, siteUrl } from "@/lib/market";

/** Every public page in every language, with hreflang alternates. Tour ids come from the default catalog. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...pages.filter((p) => p.id !== "tours").map((p) => p.path), // "/tours" itself has no page, only /tours/{id}
    ...defaultServices.map((s) => `/tours/${s.id}`),
  ];
  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${siteUrl}/${lang}${path}`,
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.7,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}${path}`])) },
    })),
  );
}
