"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { checkbox, guard, isUniqueViolation, optText, type ActionState } from "@/lib/admin/action";
import { fieldErrors } from "@/lib/admin/bookings";
import { audit, getCurrentUser } from "@/lib/auth/dal";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";

const password = z.string().min(MIN_PASSWORD_LENGTH, `Mật khẩu tối thiểu ${MIN_PASSWORD_LENGTH} ký tự`).max(200);

const userInput = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,40}$/, "3–40 ký tự: chữ thường không dấu, số, . _ -"),
  fullName: optText(120),
  role: z.enum(schema.roleEnum.enumValues),
  active: checkbox,
  password: z
    .string()
    .optional()
    .transform((v) => v || null),
});

async function otherActiveAdmins(exceptId: string) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(schema.users)
    .where(and(eq(schema.users.role, "admin"), eq(schema.users.active, true), ne(schema.users.id, exceptId)));
  return n;
}

export async function saveUser(_prev: ActionState, form: FormData): Promise<ActionState> {
  const auth = await guard("users");
  if (!auth.user) return { message: auth.error };
  const parsed = userInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại thông tin." };
  const { password: newPassword, ...data } = parsed.data;
  if (newPassword) {
    const p = password.safeParse(newPassword);
    if (!p.success) return { errors: { password: p.error.issues[0].message } };
  }
  const id = String(form.get("id") ?? "");

  try {
    if (id) {
      const self = id === auth.user.id;
      if (self && (!data.active || data.role !== "admin")) return { message: "Bạn không thể tự khóa hoặc hạ quyền tài khoản của chính mình." };
      const [current] = await db.select({ role: schema.users.role, active: schema.users.active }).from(schema.users).where(eq(schema.users.id, id));
      if (!current) return { message: "Tài khoản không tồn tại." };
      const losingAdmin = current.role === "admin" && current.active && (data.role !== "admin" || !data.active);
      if (losingAdmin && (await otherActiveAdmins(id)) === 0) return { message: "Phải còn ít nhất một quản trị viên đang hoạt động." };

      await db
        .update(schema.users)
        .set({ ...data, ...(newPassword ? { passwordHash: hashPassword(newPassword) } : {}) })
        .where(eq(schema.users.id, id));
      // Locked out or new password → end their open sessions.
      if (!data.active || newPassword) await db.delete(schema.sessions).where(eq(schema.sessions.userId, id));
    } else {
      if (!newPassword) return { errors: { password: "Nhập mật khẩu cho tài khoản mới" } };
      await db.insert(schema.users).values({ ...data, passwordHash: hashPassword(newPassword) });
    }
  } catch (e) {
    if (isUniqueViolation(e)) return { errors: { username: "Tên đăng nhập đã tồn tại" } };
    throw e;
  }
  await audit(auth.user.id, id ? "update" : "create", "user", id || null, { ...data, passwordChanged: !!newPassword });
  redirect("/admin/users?saved=1");
}

/* ---------- own account (any signed-in staff) ---------- */
const accountInput = z
  .object({
    fullName: optText(120),
    currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại"),
    newPassword: z
      .string()
      .optional()
      .transform((v) => v || null),
    confirmPassword: z.string().optional(),
  })
  .refine((v) => !v.newPassword || v.newPassword === v.confirmPassword, { message: "Mật khẩu nhập lại không khớp", path: ["confirmPassword"] });

export async function updateAccount(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  const parsed = accountInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { fullName, currentPassword, newPassword } = parsed.data;
  if (newPassword) {
    const p = password.safeParse(newPassword);
    if (!p.success) return { errors: { newPassword: p.error.issues[0].message } };
  }
  const [row] = await db.select({ hash: schema.users.passwordHash }).from(schema.users).where(eq(schema.users.id, me.id));
  if (!row || !verifyPassword(currentPassword, row.hash)) return { errors: { currentPassword: "Mật khẩu hiện tại không đúng" } };

  await db
    .update(schema.users)
    .set({ fullName, ...(newPassword ? { passwordHash: hashPassword(newPassword) } : {}) })
    .where(eq(schema.users.id, me.id));
  if (newPassword) {
    // sign out every other device, keep this one signed in with a fresh session
    await db.delete(schema.sessions).where(eq(schema.sessions.userId, me.id));
    await createSession(me.id);
  }
  await audit(me.id, "account", "user", me.id, { passwordChanged: !!newPassword });
  return { ok: true, message: newPassword ? "Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất." : "Đã lưu thông tin." };
}
