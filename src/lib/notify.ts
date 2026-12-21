import "server-only";
import { siteUrl } from "./market";

/** A new request from the public site, as staff should see it in the Telegram group. */
export type NewRequest = {
  /** "join": a join-in daily tour booked from the Tour ghép page (name + phone only) */
  kind: "booking" | "callback" | "join";
  reference: string;
  name: string;
  contact: string;
  service?: string;
  date?: string;
  guests?: number;
  vehicle?: number;
  pickup?: string;
  notes?: string | null;
  topic?: string | null;
  lang?: string;
  page?: string;
};

const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Telegram message (HTML parse mode). Every value from the guest is escaped. */
export function requestMessage(r: NewRequest, adminBase = process.env.ADMIN_URL || siteUrl) {
  const line = (label: string, value: string | number | null | undefined) =>
    value === undefined || value === null || value === "" ? null : `<b>${label}:</b> ${escape(String(value))}`;
  const digits = r.contact.replace(/[^\d+]/g, "");
  const isPhone = /^\+?\d{8,15}$/.test(digits);
  const title =
    r.kind === "join"
      ? "🚌 <b>ĐẶT TOUR GHÉP</b> — khách để lại tên & SĐT, gọi lại xác nhận ngày đi"
      : r.kind === "callback"
        ? "📞 <b>YÊU CẦU GỌI LẠI</b> — tư vấn nhanh"
        : "🧳 <b>ĐẶT TOUR MỚI</b> từ website";
  return [
    title,
    "",
    line("Khách", r.name),
    isPhone ? `<b>Liên hệ:</b> ${escape(r.contact)} (<a href="https://zalo.me/${digits.replace(/^\+?84/, "0").replace(/^\+/, "")}">Zalo</a> · <a href="https://wa.me/${digits.replace(/^\+/, "").replace(/^0/, "84")}">WhatsApp</a>)` : line("Liên hệ", r.contact),
    line("Dịch vụ", r.service),
    line("Quan tâm", r.topic),
    line("Ngày đi", r.date),
    r.guests ? line("Số khách", `${r.guests} khách${r.vehicle ? ` · xe ${r.vehicle} chỗ` : ""}`) : null,
    line("Đón tại", r.pickup),
    line("Ghi chú", r.notes ? r.notes.slice(0, 600) : null),
    line("Ngôn ngữ", r.lang),
    line("Trang", r.page),
    "",
    `Mã: <code>${escape(r.reference)}</code> · <a href="${escape(`${adminBase.replace(/\/$/, "")}/admin/bookings/${r.reference}`)}">Mở trong admin</a>`,
  ]
    .filter((part) => part !== null)
    .join("\n");
}

/**
 * Post a message to the staff Telegram group. Silently does nothing when TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID
 * are not set; never throws (the guest's request is already saved — a failed notification must not lose it).
 */
export async function sendTelegram(text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("telegram notify failed", res.status, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (error) {
    console.error("telegram notify failed", error);
    return false;
  }
}

export const notifyNewRequest = (request: NewRequest) => sendTelegram(requestMessage(request));
