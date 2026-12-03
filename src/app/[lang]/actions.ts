"use server";

import { headers } from "next/headers";
import { createBooking, parseBooking, type BookingError } from "@/lib/booking";

export type BookingState =
  | { status: "idle" }
  | { status: "success"; reference: string }
  | { status: "error"; error: BookingError | "rate" | "server" };

/** Simple per-IP limiter (per server process): 6 requests / 10 minutes. */
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 6;
const hits = new Map<string, number[]>();
function allow(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) return false;
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

export async function submitBooking(_prev: BookingState, form: FormData): Promise<BookingState> {
  // Honeypot: real visitors never see or fill this field.
  if (form.get("website")) return { status: "success", reference: "DN-RECEIVED" };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  if (!allow(ip)) return { status: "error", error: "rate" };

  const parsed = parseBooking(Object.fromEntries(form));
  if (!parsed.ok) return { status: "error", error: parsed.error };

  try {
    const result = await createBooking(parsed.data);
    if (!result.ok) return { status: "error", error: result.error };
    return { status: "success", reference: result.booking.id };
  } catch (error) {
    console.error("booking failed", error);
    return { status: "error", error: "server" };
  }
}
