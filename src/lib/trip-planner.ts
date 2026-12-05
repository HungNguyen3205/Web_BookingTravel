import type { Locale } from "./i18n";

export const OPEN_PLANNER_EVENT = "dndg:open-planner";
export const FOCUS_STUDIO_EVENT = "dndg:focus-studio";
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
export type ParsedPrompt = {
  destinations: Destination[];
  guests?: number;
  style?: string;
  language?: string;
};

export const destinationNames: Record<Locale, Record<Destination, string>> = {
  vi: { danang: "Đà Nẵng", hoian: "Hội An", hue: "Huế", bana: "Bà Nà Hills" },
  en: { danang: "Da Nang", hoian: "Hoi An", hue: "Hue", bana: "Ba Na Hills" },
  ko: { danang: "다낭", hoian: "호이안", hue: "후에", bana: "바나힐" },
};

export const travelStyleOptions: Record<Locale, readonly [string, string, string, string]> = {
  vi: ["Thư thái & thoải mái", "Văn hóa & ẩm thực", "Thiên nhiên & chụp ảnh", "Phù hợp gia đình"],
  en: ["Relaxed & comfortable", "Culture & local food", "Nature & photography", "Family-friendly"],
  ko: ["여유롭고 편안하게", "문화 & 현지 음식", "자연 & 사진", "가족과 함께"],
};

export const guideLanguageSuggestions: Record<Locale, readonly string[]> = {
  vi: ["Tiếng Việt", "Tiếng Anh", "Tiếng Hàn", "Tiếng Trung"],
  en: ["English", "Vietnamese", "Korean", "Chinese"],
  ko: ["한국어", "영어", "베트남어", "중국어"],
};

function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/** Lightweight client-side keyword extractor: pre-selects destinations, group size, style & guide language from free text. */
export function parseTripPrompt(raw: string, locale: Locale): ParsedPrompt {
  const trimmed = raw.trim();
  if (!trimmed) return { destinations: [] };
  const lower = trimmed.toLowerCase();
  const ascii = normalizeSearch(trimmed);

  const destinations: Destination[] = [];
  const destPatterns: [Destination, RegExp][] = [
    ["danang", /\b(da\s*nang|danang|son\s*tra|ngu\s*hanh\s*son|marble\s*mountain|my\s*khe|linh\s*ung)\b|다낭|선짜|오행산/],
    ["hoian", /\b(hoi\s*an|hoian|my\s*son|pho\s*co|thuyen\s*thung|lantern|coconut)\b|호이안|미선/],
    ["hue", /\b(hue|hai\s*van|dai\s*noi|co\s*do|imperial|citadel|thien\s*mu)\b|후에|하이번|황궁/],
    ["bana", /\b(ba\s*na|bana|cau\s*vang|golden\s*bridge|french\s*village|lang\s*phap)\b|바나힐|골든브릿지/],
  ];
  for (const [id, pattern] of destPatterns) {
    if (pattern.test(ascii) || pattern.test(lower)) destinations.push(id);
  }

  let guests: number | undefined;
  const guestMatch =
    ascii.match(/\b(\d{1,2})\s*(nguoi|khach|pax|guests?|people|persons?|adults?|thanh\s*vien)\b/) ??
    lower.match(/(\d{1,2})\s*(명|인)/) ??
    ascii.match(/\b(?:nhom|doan|group\s*of|for)\s*(\d{1,2})\b/);
  if (guestMatch) {
    const parsed = Number(guestMatch[1]);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 15) guests = parsed;
  } else if (/\b(cap\s*doi|couple|honeymoon|trang\s*mat|2\s*vo\s*chong)\b|커플|허니문|신혼/.test(ascii) || /커플|허니문|신혼/.test(lower)) {
    guests = 2;
  }

  const styles = travelStyleOptions[locale];
  let style: string | undefined;
  if (/\b(gia\s*dinh|tre\s*nho|tre\s*em|bo\s*me|nguoi\s*lon\s*tuoi|family|kids?|children|parents?)\b|가족|아이|부모님|효도/.test(ascii) || /가족|아이|부모님|효도/.test(lower)) {
    style = styles[3];
  } else if (/\b(am\s*thuc|an\s*ngon|van\s*hoa|di\s*san|food|culinary|culture|heritage|history)\b|맛집|음식|문화|역사/.test(ascii) || /맛집|음식|문화|역사/.test(lower)) {
    style = styles[1];
  } else if (/\b(chup\s*anh|song\s*ao|check[\s-]?in|thien\s*nhien|photo|photography|scenic|nature)\b|인생샷|사진|자연/.test(ascii) || /인생샷|사진|자연/.test(lower)) {
    style = styles[2];
  } else if (/\b(nghi\s*duong|thu\s*thai|nhe\s*nhang|resort|relax|chill|leisure|slow)\b|휴양|여유|편안/.test(ascii) || /휴양|여유|편안/.test(lower)) {
    style = styles[0];
  }

  const langMap: [RegExp, Record<Locale, string>][] = [
    [/\b(tieng\s*anh|english)\b|영어/, { vi: "Tiếng Anh", en: "English", ko: "영어" }],
    [/\b(tieng\s*han|korean)\b|한국어/, { vi: "Tiếng Hàn", en: "Korean", ko: "한국어" }],
    [/\b(tieng\s*viet|vietnamese)\b|베트남어/, { vi: "Tiếng Việt", en: "Vietnamese", ko: "베트남어" }],
    [/\b(tieng\s*nhat|japanese)\b|일본어/, { vi: "Tiếng Nhật", en: "Japanese", ko: "일본어" }],
    [/\b(tieng\s*trung|chinese|mandarin)\b|중국어/, { vi: "Tiếng Trung", en: "Chinese", ko: "중국어" }],
    [/\b(tieng\s*phap|french)\b|프랑스어/, { vi: "Tiếng Pháp", en: "French", ko: "프랑스어" }],
  ];
  let language: string | undefined;
  for (const [pattern, names] of langMap) {
    if (pattern.test(ascii) || pattern.test(lower)) {
      language = names[locale];
      break;
    }
  }

  return { destinations, guests, style, language };
}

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
