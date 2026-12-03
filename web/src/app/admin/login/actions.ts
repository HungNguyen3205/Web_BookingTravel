"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { audit } from "@/lib/auth/dal";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";

export type LoginState = { error?: string };

/** 8 failed attempts per IP+username → locked for 10 minutes (per server process). */
const LOCK_MS = 10 * 60 * 1000;
const MAX_FAILS = 8;
const fails = new Map<string, { count: number; until: number }>();

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!username || !password) return { error: "Vui lòng nhập tên đăng nhập và mật khẩu." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const key = `${ip}|${username.toLowerCase()}`;
  const record = fails.get(key);
  if (record && record.until > Date.now() && record.count >= MAX_FAILS)
    return { error: "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút." };

  const [user] = await db
    .select({ id: schema.users.id, passwordHash: schema.users.passwordHash, active: schema.users.active })
    .from(schema.users)
    .where(eq(schema.users.username, username));

  // Same message whether the user exists or not.
  if (!user || !user.active || !verifyPassword(password, user.passwordHash)) {
    const active = record && record.until > Date.now() ? record.count : 0;
    fails.set(key, { count: active + 1, until: Date.now() + LOCK_MS });
    return { error: "Sai tên đăng nhập hoặc mật khẩu." };
  }

  fails.delete(key);
  await createSession(user.id);
  await audit(user.id, "login", "user", user.id, { ip });
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logout() {
  await deleteSession();
  redirect("/admin/login");
}
