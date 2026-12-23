"use server";

import { eq, inArray } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { guard, type ActionState } from "@/lib/admin/action";
import { audit } from "@/lib/auth/dal";
import { CATALOG_TAG } from "@/lib/catalog";

/** The order of the flyers on the Tour ghép page (join-in tours are not in the private listings, so their sortOrder is free). */
export async function setJoinOrder(ids: string[]): Promise<ActionState> {
  const auth = await guard("services");
  if (!auth.user) return { message: auth.error };
  const list = z.array(z.string().min(1).max(60)).max(200).safeParse(ids);
  if (!list.success || new Set(list.data).size !== list.data.length) return { message: "Thứ tự không hợp lệ." };
  const rows = await db.select({ id: schema.services.id, joinTour: schema.services.joinTour }).from(schema.services).where(inArray(schema.services.id, list.data));
  if (rows.length !== list.data.length || rows.some((r) => !r.joinTour)) return { message: "Danh sách tour ghép đã thay đổi, hãy tải lại trang." };
  await db.transaction(async (tx) => {
    for (const [i, id] of list.data.entries()) await tx.update(schema.services).set({ sortOrder: (i + 1) * 10 }).where(eq(schema.services.id, id));
  });
  updateTag(CATALOG_TAG);
  await audit(auth.user.id, "join-order", "service", list.data[0] ?? "", { order: list.data });
  refresh();
  return { ok: true, message: "Đã lưu thứ tự hiển thị." };
}
