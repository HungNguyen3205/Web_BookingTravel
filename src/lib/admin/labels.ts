/** Vietnamese labels + badge tones for every enum shown in the admin. */
export type Tone = "gray" | "blue" | "amber" | "green" | "red" | "violet" | "gold";

export const bookingStatus = {
  new: { label: "Mới", tone: "blue" },
  consulting: { label: "Đang tư vấn", tone: "violet" },
  confirmed: { label: "Đã xác nhận", tone: "gold" },
  assigned: { label: "Đã sắp xếp", tone: "amber" },
  in_progress: { label: "Đang chạy", tone: "amber" },
  completed: { label: "Hoàn thành", tone: "green" },
  cancelled: { label: "Đã hủy", tone: "red" },
} as const satisfies Record<string, { label: string; tone: Tone }>;
export type BookingStatus = keyof typeof bookingStatus;
/** Bookings in these states are finished. */
export const closedStatuses: BookingStatus[] = ["completed", "cancelled"];

export const paymentStatus = {
  unpaid: { label: "Chưa thu", tone: "red" },
  partial: { label: "Thu một phần", tone: "amber" },
  paid: { label: "Đã thu", tone: "green" },
} as const satisfies Record<string, { label: string; tone: Tone }>;


export const bookingSources = {
  website: "Website",
  callback: "Tư vấn nhanh (gọi lại)",
  phone: "Điện thoại",
  whatsapp: "WhatsApp",
  zalo: "Zalo",
  email: "Email",
  walk_in: "Trực tiếp",
  partner: "Đối tác / đại lý",
  staff: "Nhân viên nhập",
} as const;
export const sourceLabel = (s: string) => bookingSources[s as keyof typeof bookingSources] ?? s;

export const money = (v: number | null | undefined) => `${Number(v ?? 0).toLocaleString("vi-VN")} đ`;
export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
/** Calendar day of an instant, in Vietnam time (e.g. a payment's date). */
export const formatDay = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
export const formatDateTime = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }) : "—";
