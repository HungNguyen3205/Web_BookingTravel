import type { Locale } from "./i18n";

export const OPEN_PLANNER_EVENT = "dndg:open-planner";
export const PREFILL_BOOKING_EVENT = "dndg:prefill-booking";
export const DESTINATIONS = ["danang", "hoian", "hue", "bana"] as const;
export type Destination = (typeof DESTINATIONS)[number];
export type TripDraft = {
  destinations: Destination[];
  date: string;
  guests: number;
  style: string;
  language: string;
  prompt: string;
};
export type BookingPrefill = {
  serviceId: string;
  date: string;
  guests: number;
  vehicle: "4" | "7" | "16";
  destination: string;
  notes: string;
};

export const destinationNames: Record<Locale, Record<Destination, string>> = {
  vi: { danang: "Đà Nẵng", hoian: "Hội An", hue: "Huế", bana: "Bà Nà Hills" },
  en: { danang: "Da Nang", hoian: "Hoi An", hue: "Hue", bana: "Ba Na Hills" },
  ko: { danang: "다낭", hoian: "호이안", hue: "후에", bana: "바나힐" },
};

/** Vehicle capacity includes the driver; keep this aligned with bookingInput on the server. */
export function vehicleForGuests(guests: number): BookingPrefill["vehicle"] {
  if (!Number.isInteger(guests) || guests < 1 || guests > 15) throw new RangeError("Guests must be between 1 and 15");
  return guests <= 3 ? "4" : guests <= 6 ? "7" : "16";
}

export function isTravelDate(value: string, minDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < minDate) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

/** Only suggest IDs which are currently active in the real catalog. */
export function serviceForTrip(destinations: Destination[], availableIds: string[]) {
  const preferred = destinations.length === 1
    ? ({ danang: "danang", hoian: "heritage", hue: "hue", bana: "bana" } as const)[destinations[0]]
    : "custom";
  return [preferred, "custom", "5-day"].find((id) => availableIds.includes(id));
}

/** Reapplying the planner must not duplicate its brief or erase notes already typed by the guest. */
export function mergeTripNotes(current: string, incoming: string) {
  return !current ? incoming : current.includes(incoming) ? current : `${current}\n\n${incoming}`;
}

export function createBookingPrefill(draft: TripDraft, availableIds: string[], locale: Locale, minDate: string): BookingPrefill | null {
  if (!draft.destinations.length || !isTravelDate(draft.date, minDate)) return null;
  if (!Number.isInteger(draft.guests) || draft.guests < 1 || draft.guests > 15) return null;
  const serviceId = serviceForTrip(draft.destinations, availableIds);
  if (!serviceId) return null;
  const destination = draft.destinations.map((id) => destinationNames[locale][id]).join(" · ");
  const labels = {
    vi: ["Bản phác thảo chuyến đi", "Điểm muốn ghé", "Ngày đi", "Số khách", "Phong cách", "Ngôn ngữ HDV mong muốn (cần xác nhận)", "Mong muốn thêm"],
    en: ["Trip planning brief", "Places to visit", "Travel date", "Guests", "Travel style", "Preferred guide language (subject to confirmation)", "Other wishes"],
    ko: ["여행 계획 초안", "희망 여행지", "여행 날짜", "인원", "여행 스타일", "희망 가이드 언어 (확인 필요)", "추가 요청"],
  }[locale];
  const values = [destination, draft.date, String(draft.guests), draft.style.slice(0, 120), draft.language.slice(0, 120), draft.prompt.trim().slice(0, 800)];
  const notes = [labels[0], ...values.map((value, i) => `${labels[i + 1]}: ${value || "—"}`)].join("\n");
  return { serviceId, date: draft.date, guests: draft.guests, vehicle: vehicleForGuests(draft.guests), destination, notes };
}
