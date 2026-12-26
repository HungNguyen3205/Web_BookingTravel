import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db, schema } from "@/db";
import { can, type Module } from "./permissions";
import { SESSION_COOKIE, userForToken } from "./session";

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof userForToken>>>;

/**
 * Signed-in user or null. Memoized per render pass.
 * connection() marks everything after it as request-time, so the session-expiry check
 * (and pages' "today" dates) never run during Next's runtime prerender for prefetching.
 */
export const getCurrentUser = cache(async () => {
  await connection();
  return userForToken((await cookies()).get(SESSION_COOKIE)?.value);
});

/** For pages: redirect to login when signed out, to the dashboard when the role lacks the module (Blog Studio for people who only have that). */
export async function requirePage(module: Module): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, module)) redirect(can(user.role, "dashboard") ? "/admin?denied=" + module : "/admin/blog");
  return user;
}

export class AuthError extends Error {}

/** For Server Actions and Route Handlers: throws instead of redirecting. */
export async function requireAction(module: Module): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
  if (!can(user.role, module)) throw new AuthError("Bạn không có quyền thực hiện thao tác này.");
  return user;
}

/** Append-only trail of who changed what. Never blocks the main action. */
export async function audit(userId: string, action: string, entity: string, entityId: string | null, data?: unknown) {
  try {
    await db.insert(schema.auditLogs).values({ userId, action, entity, entityId, data: data ?? null });
  } catch (error) {
    console.error("audit log failed", error);
  }
}
