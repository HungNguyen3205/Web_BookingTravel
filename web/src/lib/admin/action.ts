import "server-only";
import { z } from "zod";
import { AuthError, requireAction, type CurrentUser } from "@/lib/auth/dal";
import type { Module } from "@/lib/auth/permissions";

/** Shape returned by every admin form action. */
export type ActionState = { ok?: boolean; message?: string; errors?: Partial<Record<string, string>> };

/** Permission check for Server Actions that returns a form message instead of throwing. */
export async function guard(module: Module): Promise<{ user: CurrentUser; error?: undefined } | { user?: undefined; error: string }> {
  try {
    return { user: await requireAction(module) };
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    throw e;
  }
}

export const isUniqueViolation = (e: unknown) =>
  typeof e === "object" &&
  e !== null &&
  ((e as { code?: string }).code === "23505" || (e as { cause?: { code?: string } }).cause?.code === "23505");

/* ---------- reusable zod pieces ---------- */
export const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .optional()
    .transform((v) => v || null);
export const reqText = (label: string, max: number) => z.string().trim().min(1, label).max(max, `Tối đa ${max} ký tự`);
export const optDate = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Ngày không hợp lệ")
  .optional()
  .transform((v) => v || null);
export const reqDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Chọn ngày");
export const moneyInt = z.coerce.number().int("Phải là số nguyên").min(0, "Không được âm").max(100_000_000_000, "Số tiền quá lớn");
export const optMoney = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v?.trim()) return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: "Nhập số nguyên ≥ 0 hoặc để trống" });
      return z.NEVER;
    }
    return n;
  });
export const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true" || v === "1");
