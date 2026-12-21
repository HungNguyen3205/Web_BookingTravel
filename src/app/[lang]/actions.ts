"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { db, schema } from "@/db";
import {
  createBooking,
  findOrCreateCustomer,
  newReference,
  parseBooking,
  todayInVietnam,
  type BookingError,
} from "@/lib/booking";
import { notifyNewRequest } from "@/lib/notify";
import { formatLabelVi, isTourFormat } from "@/lib/tour-formats";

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

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export async function submitBooking(_prev: BookingState, form: FormData): Promise<BookingState> {
  // Honeypot: real visitors never see or fill this field.
  if (form.get("website")) return { status: "success", reference: "DN-RECEIVED" };

  if (!allow(await clientIp())) return { status: "error", error: "rate" };

  const parsed = parseBooking(Object.fromEntries(form));
  if (!parsed.ok) return { status: "error", error: parsed.error };

  try {
    const result = await createBooking(parsed.data);
    if (!result.ok) return { status: "error", error: result.error };
    const b = parsed.data;
    after(() =>
      notifyNewRequest({
        kind: "booking",
        reference: result.booking.id,
        name: b.name,
        contact: b.contact,
        service: result.booking.serviceName,
        date: b.time ? `${b.date} · ${b.time}` : b.date,
        guests: b.guests,
        vehicle: b.vehicle,
        pickup: b.pickup,
        notes: [b.destination && `Điểm đến: ${b.destination}`, b.nationality && `Quốc tịch: ${b.nationality}`, b.notes].filter(Boolean).join("\n") || null,
      }),
    );
    return { status: "success", reference: result.booking.id };
  } catch (error) {
    console.error("booking failed", error);
    return { status: "error", error: "server" };
  }
}

export type CallbackState =
  | { status: "idle" }
  | { status: "success"; reference: string; name: string }
  | { status: "error"; error: "name" | "phone" | "rate" | "server" };

const CALLBACK_TOPICS = ["tour", "guide", "tickets", "other"] as const;
const TOPIC_LABEL: Record<(typeof CALLBACK_TOPICS)[number], string> = {
  tour: "Tour riêng",
  guide: "Tài xế kiêm hướng dẫn viên",
  tickets: "Vé & khách sạn",
  other: "Khác",
};

/**
 * Quick-consult forms: the floating helper (name + phone) and the tour page's rail card (phone only — `nameOptional`,
 * plus the tour the guest was looking at in `tour`). Saved as a "new" request
 * (source "callback") so staff see it in Admin → Đặt chỗ and call the guest back.
 */
export async function submitCallback(_prev: CallbackState, form: FormData): Promise<CallbackState> {
  const name = String(form.get("name") ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const phone = String(form.get("phone") ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
  if (form.get("website")) return { status: "success", reference: "DN-RECEIVED", name };

  const nameOptional = form.get("nameOptional") === "1";
  if (name.length < 2 && !nameOptional) return { status: "error", error: "name" };
  const guestName = name.length >= 2 ? name : "Khách chưa để tên";
  const digits = phone.replace(/\D/g, "");
  if (!/^\+?[\d\s().-]+$/.test(phone) || digits.length < 8 || digits.length > 15) return { status: "error", error: "phone" };
  if (!allow(await clientIp())) return { status: "error", error: "rate" };

  const rawTopic = String(form.get("topic") ?? "");
  const tour = String(form.get("tour") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const rawFormat = form.get("format");
  const format = isTourFormat(rawFormat) ? formatLabelVi(rawFormat) : null;
  const topic = tour
    ? `Tour: ${tour}${format ? ` · Hình thức: ${format}` : ""}`
    : (CALLBACK_TOPICS as readonly string[]).includes(rawTopic)
      ? TOPIC_LABEL[rawTopic as keyof typeof TOPIC_LABEL]
      : null;
  const lang = String(form.get("lang") ?? "").slice(0, 5);
  const page = String(form.get("page") ?? "").slice(0, 200);
  // the Tour ghép page books a tour straight from its flyer: link the request to that tour
  const rawService = String(form.get("serviceId") ?? "").slice(0, 60);
  const [service] = rawService
    ? await db
        .select({ id: schema.services.id, nameVi: schema.services.nameVi })
        .from(schema.services)
        .where(and(eq(schema.services.id, rawService), eq(schema.services.active, true)))
    : [];
  const joinBooking = !!service && rawFormat === "join";
  const notes = [
    joinBooking ? "[Đặt tour ghép] Khách để lại tên & SĐT từ trang Tour ghép — gọi lại xác nhận ngày đi, số khách, điểm đón." : "[Gọi lại nhanh] Khách để lại SĐT, cần gọi lại tư vấn.",
    topic && `Quan tâm: ${topic}`, lang && `Ngôn ngữ trang: ${lang}`, page && `Trang: ${page}`]
    .filter(Boolean)
    .join("\n");

  try {
    const reference = await db.transaction(async (tx) => {
      const customerId = await findOrCreateCustomer(tx, { name: guestName, contact: phone, source: "callback" });
      const [row] = await tx
        .insert(schema.bookings)
        .values({
          id: newReference(),
          serviceId: service?.id ?? null,
          serviceName: service ? `${service.nameVi}${joinBooking ? " · Tour ghép" : ""}` : "Yêu cầu tư vấn nhanh",
          customerId,
          customerName: guestName,
          contact: phone,
          travelDate: todayInVietnam(),
          guests: 1,
          vehicleSeats: 4,
          pickup: "—",
          notes,
          source: "callback",
        })
        .returning({ id: schema.bookings.id });
      return row.id;
    });
    after(() =>
      notifyNewRequest({
        kind: joinBooking ? "join" : "callback",
        reference,
        name: guestName,
        contact: phone,
        service: service ? `${service.nameVi}${joinBooking ? " · Tour ghép" : ""}` : undefined,
        topic: joinBooking ? null : topic,
        lang: lang || undefined,
        page: page || undefined,
      }),
    );
    return { status: "success", reference, name };
  } catch (error) {
    console.error("callback failed", error);
    return { status: "error", error: "server" };
  }
}
