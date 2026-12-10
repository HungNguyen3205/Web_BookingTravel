import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import type { Video } from "./videos";

export const VIDEOS_TAG = "videos";

/** The videos shown on the site, in admin order. Cached in server memory; Admin → Video refreshes it at once. */
export async function getVideos(): Promise<Video[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(VIDEOS_TAG);
  const v = schema.videos;
  const rows = await db.select().from(v).where(eq(v.active, true)).orderBy(asc(v.sortOrder), asc(v.createdAt));
  return rows
    .filter((r) => r.src || r.youtube || r.facebook)
    .map((r) => ({
      id: r.id,
      src: r.src ?? undefined,
      youtube: r.youtube ?? undefined,
      facebook: r.facebook ?? undefined,
      // YouTube always has a thumbnail to fall back on
      poster: r.poster ?? (r.youtube ? `https://i.ytimg.com/vi/${r.youtube}/hqdefault.jpg` : undefined),
      title: { en: r.title, vi: r.titleVi, ko: r.titleKo || r.title },
      place: { en: r.place ?? "", vi: r.placeVi || r.place || "", ko: r.placeKo || r.place || "" },
      book: r.serviceId ?? undefined,
    }));
}
