"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import {
  createBookingPrefill,
  destinationNames,
  DESTINATIONS,
  guideLanguageSuggestions,
  isTravelDate,
  OPEN_PLANNER_EVENT,
  parseTripPrompt,
  PREFILL_BOOKING_EVENT,
  travelStyleOptions,
  vehicleForGuests,
  type Destination,
  type TripDraft,
} from "@/lib/trip-planner";
import type { ServiceView } from "@/lib/views";
import { Icon } from "./icons";

type Props = {
  locale: Locale;
  minDate: string;
  services: ServiceView[];
  whatsapp: string;
  zalo: string;
  phone: string;
  phoneDisplay: string;
};

type ChatMessage = {
  id: number;
  role: "bot" | "user";
  text: string;
};

type WorkspaceTab = "chat" | "tours" | "services" | "support";
type ChatStage = "guests" | "destinations" | "date" | "style" | "done";

function matchTours(services: ServiceView[], draft: TripDraft, durationHint: string): ServiceView[] {
  const tours = services.filter((s) => s.type === "tour");
  if (!draft.destinations.length && !durationHint) return tours.filter((s) => s.featured).slice(0, 6);

  const scored = tours.map((tour) => {
    let score = tour.featured ? 2 : 0;
    const hay = `${tour.id} ${tour.name} ${tour.description} ${tour.duration}`.toLowerCase();
    if (durationHint && (tour.id === durationHint || hay.includes(durationHint))) score += 6;
    for (const d of draft.destinations) {
      if (d === "hoian" && (hay.includes("hoi an") || hay.includes("hội an") || hay.includes("heritage") || hay.includes("countryside") || hay.includes("호이안"))) score += 3;
      if (d === "hue" && (hay.includes("hue") || hay.includes("huế") || hay.includes("6-day") || hay.includes("5-day") || hay.includes("후에"))) score += 3;
      if (d === "bana" && (hay.includes("ba na") || hay.includes("bà nà") || hay.includes("bana") || hay.includes("바나"))) score += 3;
      if (d === "danang" && (hay.includes("da nang") || hay.includes("đà nẵng") || hay.includes("danang") || hay.includes("다낭"))) score += 2;
    }
    return { tour, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .map((item) => item.tour)
    .slice(0, 6);
}

/**
 * GoDaNang-inspired 3-pane Premium Concierge workspace:
 * - Guided conversational Q&A (no fake AI or fake live-agent simulation)
 * - Live real-catalog tour recommendations + vehicle & support tabs
 * - Real-time Trip Summary card transferring cleanly into #booking-form
 */
export function TravelConcierge({ locale, minDate, services, whatsapp, zalo, phone, phoneDisplay }: Props) {
  const t = translator(locale);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [greeting, setGreeting] = useState(false);
  const [tab, setTab] = useState<WorkspaceTab>("chat");
  const [stage, setStage] = useState<ChatStage>("guests");
  const [error, setError] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [durationHint, setDurationHint] = useState("");
  const [selectedTourId, setSelectedTourId] = useState("");
  const [guestsTouched, setGuestsTouched] = useState(false);
  const [draft, setDraft] = useState<TripDraft>({
    destinations: [],
    date: "",
    guests: 2,
    style: "",
    language: "",
    prompt: "",
  });

  const initialGreeting = t(
    "Welcome to Da Nang Driver-Guide! I will note a few quick details so Mr. Lam's team can suggest the best private route and vehicle. How many guests are travelling in your group?",
    "Xin chào anh/chị! Mình ghi nhận nhanh vài tiêu chí để đội ngũ anh Lâm (15+ năm kinh nghiệm) gợi ý lịch trình & xe riêng phù hợp nhất nhé. Nhóm mình khoảng bao nhiêu người?",
    "다낭 드라이버 가이드에 오신 것을 환영합니다! 람 기사님 팀이 최적의 단독 일정과 차량을 제안할 수 있도록 몇 가지만 여쭤볼게요. 일행은 몇 분이신가요?",
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => [{ id: 1, role: "bot", text: initialGreeting }]);
  const msgId = useRef(2);
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const streamEnd = useRef<HTMLDivElement>(null);
  const storageKey = `dndg:greeting:v1:${locale}`;

  function pushMessages(...entries: Omit<ChatMessage, "id">[]) {
    setMessages((prev) => [
      ...prev,
      ...entries.map((entry) => ({ ...entry, id: msgId.current++ })),
    ]);
  }

  function dismissGreeting() {
    setGreeting(false);
    try {
      sessionStorage.setItem(storageKey, "dismissed");
    } catch {
      /* Storage may be disabled. */
    }
  }

  const serviceIds = useMemo(() => services.filter((s) => s.type === "tour").map((s) => s.id), [services]);

  function openPlanner(prompt?: string) {
    dismissGreeting();
    setMinimized(false);
    setTab("chat");
    setError("");
    if (prompt?.trim()) {
      const clean = prompt.trim().slice(0, 800);
      const parsed = parseTripPrompt(clean, locale);
      setDraft((prev) => ({
        ...prev,
        prompt: clean,
        destinations: parsed.destinations.length ? parsed.destinations : prev.destinations,
        guests: parsed.guests ?? prev.guests,
        style: parsed.style ?? prev.style,
        language: parsed.language ?? prev.language,
      }));
      if (parsed.guests) setGuestsTouched(true);

      const nextStage: ChatStage = !parsed.guests
        ? "guests"
        : !parsed.destinations.length
          ? "destinations"
          : "date";
      setStage(nextStage);

      const recognized: string[] = [];
      if (parsed.guests) {
        recognized.push(`${parsed.guests} ${t("guests", "khách", "명")} (${vehicleForGuests(parsed.guests)} ${t("seats", "chỗ", "인승")})`);
      }
      if (parsed.destinations.length) {
        recognized.push(parsed.destinations.map((d) => destinationNames[locale][d]).join(" · "));
      }
      if (parsed.style) recognized.push(parsed.style);
      if (parsed.language) recognized.push(parsed.language);

      const reply =
        recognized.length > 0
          ? nextStage === "guests"
            ? t(
                `Noted ${recognized.join(" • ")}. How many guests are travelling so I can match the right 4, 7 or 16-seat private car?`,
                `Mình đã ghi nhận: ${recognized.join(" • ")}. Nhóm mình đi khoảng bao nhiêu người để mình chọn xe 4, 7 hay 16 chỗ phù hợp nhé?`,
                `${recognized.join(" • ")} 내용을 기록했습니다. 알맞은 전용 차량(4·7·16인승) 추천을 위해 인원을 알려주세요.`,
              )
            : nextStage === "destinations"
              ? t(
                  `Got it — ${recognized.join(" • ")}! Which destinations around Da Nang, Hoi An or Hue would you love to explore?`,
                  `Mình đã ghi nhận: ${recognized.join(" • ")}! Anh/chị muốn khám phá những điểm nào tại Đà Nẵng, Hội An hay Huế?`,
                  `${recognized.join(" • ")} 확인했습니다! 다낭, 호이안, 후에 중 어디를 둘러보고 싶으세요?`,
                )
              : t(
                  `Wonderful! Noted ${recognized.join(" • ")}. Pick your travel date and trip length below — I've also updated matching tours in the Tours tab!`,
                  `Tuyệt vời! Đã ghi nhận: ${recognized.join(" • ")}. Anh/chị chọn ngày đi dự kiến và số ngày nhé — mình cũng đã lọc sẵn các tour hợp gu ở mục Tours!`,
                  `좋아요! ${recognized.join(" • ")} 내용이 반영되었습니다. 출발 날짜와 일정을 선택해 주세요. 맞춤 투어도 Tours 탭에 정리해 두었습니다!`,
                )
          : t(
              "Thanks for sharing! Let's confirm your group size first so we can match the right private vehicle.",
              "Cảm ơn anh/chị đã chia sẻ! Mình chốt nhanh số lượng thành viên trước để chọn cỡ xe riêng phù hợp nhé.",
              "감사합니다! 먼저 인원을 확인해 편안한 전용 차량을 맞춰 드릴게요.",
            );

      setMessages([
        { id: msgId.current++, role: "bot", text: initialGreeting },
        { id: msgId.current++, role: "user", text: clean },
        { id: msgId.current++, role: "bot", text: reply },
      ]);
    }
    setOpen(true);
  }

  function closePlanner() {
    setOpen(false);
    launcher.current?.focus();
  }

  function resetChat() {
    setDraft({ destinations: [], date: "", guests: 2, style: "", language: "", prompt: "" });
    setDurationHint("");
    setSelectedTourId("");
    setGuestsTouched(false);
    setStage("guests");
    setTab("chat");
    setError("");
    setInputValue("");
    setMessages([{ id: msgId.current++, role: "bot", text: initialGreeting }]);
  }

  const openPlannerRef = useRef(openPlanner);
  useEffect(() => {
    openPlannerRef.current = openPlanner;
  });

  useEffect(() => {
    const greet = window.setTimeout(() => {
      try {
        if (sessionStorage.getItem(storageKey)) return;
      } catch {
        /* Continue without persistence. */
      }
      setGreeting(true);
    }, 1800);
    const hide = window.setTimeout(() => setGreeting(false), 12000);
    const onOpen = (event: Event) => openPlannerRef.current((event as CustomEvent<{ prompt?: string }>).detail?.prompt);
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-planner]")) return;
      event.preventDefault();
      openPlannerRef.current();
    };
    window.addEventListener(OPEN_PLANNER_EVENT, onOpen);
    document.addEventListener("click", onClick);
    return () => {
      window.clearTimeout(greet);
      window.clearTimeout(hide);
      window.removeEventListener(OPEN_PLANNER_EVENT, onOpen);
      document.removeEventListener("click", onClick);
    };
  }, [storageKey]);

  useEffect(() => {
    if (!open) return;
    heading.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (open && tab === "chat") {
      streamEnd.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "end",
      });
    }
  }, [messages.length, stage, open, tab]);

  const effectiveServiceIds = useMemo(
    () => (selectedTourId && serviceIds.includes(selectedTourId) ? [selectedTourId, ...serviceIds] : serviceIds),
    [selectedTourId, serviceIds],
  );

  const rawPrefill = useMemo(
    () => createBookingPrefill(draft, effectiveServiceIds, locale, minDate),
    [draft, effectiveServiceIds, locale, minDate],
  );

  const prefill = useMemo(() => {
    if (!rawPrefill) return null;
    if (selectedTourId && serviceIds.includes(selectedTourId)) {
      return { ...rawPrefill, serviceId: selectedTourId };
    }
    return rawPrefill;
  }, [rawPrefill, selectedTourId, serviceIds]);

  const matchedTours = useMemo(() => matchTours(services, draft, durationHint), [services, draft, durationHint]);
  const guestsValid = Number.isInteger(draft.guests) && draft.guests >= 1 && draft.guests <= 15;
  const recommendedSeats = guestsValid ? vehicleForGuests(draft.guests) : "4";

  function chooseGuests(count: number, label: string) {
    setError("");
    setGuestsTouched(true);
    setDraft((prev) => ({ ...prev, guests: count }));
    const car = vehicleForGuests(count);
    const next: ChatStage = draft.destinations.length ? (isTravelDate(draft.date, minDate) ? "style" : "date") : "destinations";
    setStage(next);
    pushMessages(
      { role: "user", text: label },
      {
        role: "bot",
        text:
          next === "destinations"
            ? t(
                `Noted ${count} guests — a private ${car}-seater (driver included) will be very comfortable. Where would you love to explore?`,
                `Mình đã ghi lại: nhóm ${count} khách — xe riêng ${car} chỗ (đã tính ghế tài xế) sẽ rất rộng rãi. Anh/chị muốn khám phá những điểm nào?`,
                `${count}명 일행으로 기록했습니다 — 기사님 포함 ${car}인승 전용 차량이 딱 좋아요. 어디를 여행하고 싶으세요?`,
              )
            : t(
                `Updated to ${count} guests (${car}-seater car). Choose your travel date below so we can prepare your brief.`,
                `Đã cập nhật ${count} khách (xe riêng ${car} chỗ). Anh/chị chọn ngày đi dự kiến bên dưới nhé.`,
                `${count}명 (${car}인승 차량)으로 업데이트되었습니다. 희망 출발일을 선택해 주세요.`,
              ),
      },
    );
  }

  function chooseDestinationPreset(dests: Destination[], label: string, tourId?: string) {
    setError("");
    setDraft((prev) => ({ ...prev, destinations: dests }));
    if (tourId && serviceIds.includes(tourId)) setSelectedTourId(tourId);
    setStage("date");
    const destText = dests.map((d) => destinationNames[locale][d]).join(" · ");
    pushMessages(
      { role: "user", text: label },
      {
        role: "bot",
        text: t(
          `Great route: ${destText}! When do you plan to start, and how many days would you like to spend?`,
          `Cung đường rất đẹp: ${destText}! Anh/chị dự kiến khởi hành ngày nào và đi khoảng mấy ngày?`,
          `멋진 코스네요: ${destText}! 출발 예정일과 여행 기간을 알려주세요.`,
        ),
      },
    );
  }

  function toggleDestination(destination: Destination) {
    setError("");
    setDraft((prev) => ({
      ...prev,
      destinations: prev.destinations.includes(destination)
        ? prev.destinations.filter((v) => v !== destination)
        : [...prev.destinations, destination],
    }));
  }

  function confirmDestinations() {
    if (!draft.destinations.length) {
      setError(t("Choose at least one destination.", "Anh/chị chọn ít nhất một điểm muốn ghé nhé.", "여행지를 하나 이상 선택해 주세요."));
      return;
    }
    const label = draft.destinations.map((d) => destinationNames[locale][d]).join(" · ");
    chooseDestinationPreset(draft.destinations, label);
  }

  function chooseDuration(hintId: string, label: string) {
    setError("");
    setDurationHint(hintId);
    if (serviceIds.includes(hintId)) setSelectedTourId(hintId);
    pushMessages(
      { role: "user", text: label },
      {
        role: "bot",
        text: isTravelDate(draft.date, minDate)
          ? t(
              `Noted ${label}! Choose your preferred travel pace or guide language below.`,
              `Đã ghi nhận ${label}! Anh/chị chọn thêm phong cách du lịch hoặc ngôn ngữ HDV mong muốn nhé.`,
              `${label} 일정으로 기록했습니다! 원하시는 여행 스타일이나 가이드 언어를 선택해 주세요.`,
            )
          : t(
              `Noted ${label}! Now pick your preferred travel date below so our team can check vehicle & driver-guide availability.`,
              `Đã ghi nhận ${label}! Anh/chị chọn ngày khởi hành dự kiến bên dưới để đội ngũ kiểm tra xe & tài xế kiêm HDV nhé.`,
              `${label} 일정이 반영되었습니다! 차량과 가이드 가능 여부 확인을 위해 출발 날짜를 선택해 주세요.`,
            ),
      },
    );
    if (isTravelDate(draft.date, minDate)) setStage("style");
  }

  function confirmDate() {
    if (!isTravelDate(draft.date, minDate)) {
      setError(t("Please choose a date from today onwards.", "Vui lòng chọn ngày khởi hành từ hôm nay trở đi.", "오늘 이후의 날짜를 선택해 주세요."));
      return;
    }
    setError("");
    setStage("style");
    pushMessages(
      { role: "user", text: `${t("Travel date", "Ngày đi", "출발일")}: ${draft.date}` },
      {
        role: "bot",
        text: t(
          "Almost ready! What travel pace do you enjoy most, and do you have a preferred guide language?",
          "Gần xong rồi! Anh/chị thích phong cách chuyến đi nào nhất và có cần ngôn ngữ HDV cụ thể không?",
          "거의 다 되었습니다! 선호하시는 여행 스타일과 희망 가이드 언어가 있으신가요?",
        ),
      },
    );
  }

  function chooseStyle(styleLabel: string) {
    setError("");
    setDraft((prev) => ({ ...prev, style: styleLabel }));
    setStage("done");
    pushMessages(
      { role: "user", text: styleLabel || t("Let our team suggest", "Để đội ngũ gợi ý", "담당자 추천") },
      {
        role: "bot",
        text: t(
          "Your private trip brief is ready! Review the summary on the right, browse matched tours in the Tours tab, or send everything straight into the booking form.",
          "Hồ sơ chuyến đi đã sẵn sàng! Anh/chị xem tóm tắt bên phải, tham khảo các tour phù hợp ở mục Tours, hoặc bấm chuyển thẳng vào form đặt dịch vụ nhé.",
          "여행 초안이 완성되었습니다! 오른쪽 요약과 Tours 탭의 추천 일정을 확인하시고 예약 양식으로 바로 보내 보세요.",
        ),
      },
    );
  }

  function handleChatInputSubmit(event: React.FormEvent) {
    event.preventDefault();
    const text = inputValue.trim();
    if (!text) return;
    setInputValue("");
    setError("");

    const parsed = parseTripPrompt(text, locale);
    const numOnly = text.match(/^\s*(\d{1,2})\s*$/);
    const extractedGuests = parsed.guests ?? (stage === "guests" && numOnly ? Number(numOnly[1]) : undefined);
    const validGuests = extractedGuests && extractedGuests >= 1 && extractedGuests <= 15 ? extractedGuests : undefined;
    const dateMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
    const validDate = dateMatch && isTravelDate(dateMatch[1], minDate) ? dateMatch[1] : undefined;

    const nextDraft: TripDraft = {
      ...draft,
      guests: validGuests ?? draft.guests,
      destinations: parsed.destinations.length ? Array.from(new Set([...draft.destinations, ...parsed.destinations])) : draft.destinations,
      date: validDate ?? draft.date,
      style: parsed.style ?? draft.style,
      language: parsed.language ?? draft.language,
      prompt: draft.prompt ? `${draft.prompt} · ${text}`.slice(0, 800) : text.slice(0, 800),
    };
    setDraft(nextDraft);
    if (validGuests) setGuestsTouched(true);

    const nextStage: ChatStage =
      stage === "guests" && !validGuests && !nextDraft.destinations.length
        ? "guests"
        : !nextDraft.destinations.length
          ? "destinations"
          : !isTravelDate(nextDraft.date, minDate)
            ? "date"
            : !nextDraft.style
              ? "style"
              : "done";

    setStage(nextStage);

    const reply =
      nextStage === "guests"
        ? t(
            "Got your note! Could you let me know how many guests (1–15) are joining so I match the right private car?",
            "Mình đã ghi chú mong muốn của anh/chị! Nhóm mình gồm mấy khách (1–15 người) để mình chọn cỡ xe phù hợp nhé?",
            "메모를 남겼습니다! 차량 추천을 위해 인원(1~15명)을 알려주시겠어요?",
          )
        : nextStage === "destinations"
          ? t(
              "Noted! Which destinations would you like to include (Da Nang, Hoi An, Hue or Ba Na Hills)?",
              "Đã ghi nhận! Anh/chị muốn kết hợp những điểm đến nào (Đà Nẵng, Hội An, Huế hay Bà Nà Hills)?",
              "확인했습니다! 다낭, 호이안, 후에, 바나힐 중 어떤 곳을 포함할까요?",
            )
          : nextStage === "date"
            ? t(
                "Saved to your brief! Pick your preferred travel date below to finish your request.",
                "Đã cập nhật vào hồ sơ! Anh/chị chọn ngày đi dự kiến bên dưới để hoàn thiện nhé.",
                "요약에 반영되었습니다! 아래에서 희망 출발일을 선택해 주세요.",
              )
            : nextStage === "style"
              ? t(
                  "Great! Pick a travel style below or tap Skip to complete your brief right away.",
                  "Tuyệt vời! Chọn thêm gu trải nghiệm bên dưới hoặc bấm Bỏ qua để xem bản hoàn chỉnh ngay nhé.",
                  "좋아요! 여행 스타일을 고르시거나 건너뛰기를 눌러 초안을 완성해 보세요.",
                )
              : t(
                  "Updated your trip brief! Tap “Send to booking form” whenever you're ready for your personal quote.",
                  "Đã bổ sung vào hồ sơ chuyến đi! Bấm “Chuyển vào form đặt dịch vụ” bất cứ lúc nào để nhận báo giá riêng từ anh Lâm nhé.",
                  "여행 초안에 반영되었습니다! 준비되시면 “예약 양식으로 보내기”를 눌러 맞춤 견적을 받아보세요.",
                );

    pushMessages({ role: "user", text }, { role: "bot", text: reply });
  }

  function finishAndTransfer(tourOverride?: string) {
    const targetPrefill =
      tourOverride && rawPrefill && serviceIds.includes(tourOverride)
        ? { ...rawPrefill, serviceId: tourOverride }
        : prefill;
    if (!targetPrefill) {
      setTab("chat");
      setError(
        !draft.destinations.length
          ? t("Choose at least one destination first.", "Chọn ít nhất 1 điểm đến trước khi chuyển nhé.", "먼저 여행지를 하나 이상 선택해 주세요.")
          : !isTravelDate(draft.date, minDate)
            ? t("Pick a travel date from today onwards first.", "Chọn ngày đi từ hôm nay trở đi trước khi chuyển nhé.", "오늘 이후 날짜를 먼저 선택해 주세요.")
            : t("Guests must be between 1 and 15.", "Số khách phải từ 1–15 người.", "인원은 1~15명이어야 합니다."),
      );
      return;
    }
    window.dispatchEvent(
      new CustomEvent(PREFILL_BOOKING_EVENT, {
        detail: {
          ...targetPrefill,
          destinations: draft.destinations,
          style: draft.style,
          language: draft.language,
        },
      }),
    );
    setOpen(false);
    const form = document.getElementById("booking-form") ?? document.getElementById("booking");
    form?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
    form?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
  }

  const stageLabel: Record<ChatStage, string> = {
    guests: t("Step: Group size", "Bước: Số người", "단계: 인원"),
    destinations: t("Step: Destinations", "Bước: Điểm đến", "단계: 여행지"),
    date: t("Step: Date & length", "Bước: Ngày & số ngày", "단계: 날짜·일정"),
    style: t("Step: Travel style", "Bước: Phong cách", "단계: 여행 스타일"),
    done: t("Ready to quote ✓", "Sẵn sàng gửi ✓", "견적 준비 완료 ✓"),
  };

  const composerPlaceholder: Record<ChatStage, string> = {
    guests: t("How many guests are travelling? (e.g. 4 guests)…", "Nhóm mình đi khoảng bao nhiêu người để mình chọn xe chuẩn hơn?", "일행은 몇 분이신가요? (예: 4명)…"),
    destinations: t("Which places? (Da Nang, Hoi An, Hue, Ba Na)…", "Anh/chị muốn đi Đà Nẵng, Hội An, Huế hay Bà Nà Hills?", "다낭, 호이안, 후에, 바나힐 중 어디를 가고 싶으세요?"),
    date: t("Add any note or pick a travel date above…", "Nhập mong muốn thêm hoặc chọn ngày khởi hành ở trên…", "추가 요청을 입력하거나 위에서 출발일을 선택하세요…"),
    style: t("Preferred pace or guide language (English, Korean…)?", "Thích lịch nhẹ nhàng, ẩm thực hay cần HDV ngôn ngữ nào?", "원하시는 스타일이나 가이드 언어를 알려주세요…"),
    done: t("Add another note to your trip brief…", "Nhắn thêm yêu cầu riêng để cập nhật vào hồ sơ…", "추가로 남기실 요청 사항을 입력해 주세요…"),
  };

  const styles = travelStyleOptions[locale];
  const langChips = guideLanguageSuggestions[locale];
  const waHref = prefill ? `${whatsapp}?text=${encodeURIComponent(prefill.notes)}` : whatsapp;

  return (
    <div className={`travel-concierge${minimized ? " is-minimized" : ""}`}>
      {greeting && !open && !minimized ? (
        <div className="concierge-greeting">
          <button
            type="button"
            className="greeting-dismiss"
            onClick={dismissGreeting}
            aria-label={t("Dismiss greeting", "Ẩn lời chào", "인사 닫기")}
          >
            ×
          </button>
          <button type="button" className="greeting-message" onClick={() => openPlanner()}>
            <b>{t("Hello, welcome!", "Xin chào anh/chị!", "안녕하세요!")}</b>
            <span>{t("Shall we design your private Central Vietnam trip?", "Trò chuyện nhanh để dựng lịch trình riêng nhé?", "맞춤 단독 여행을 함께 계획해 볼까요?")}</span>
          </button>
        </div>
      ) : null}

      {open ? (
        <div
          className="cg-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) closePlanner();
          }}
        >
          <section
            id={`${titleId}-panel`}
            className="cg-workspace"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            {/* Left Workspace Navigation Rail */}
            <aside className="cg-rail">
              <div className="cg-rail-brand">
                <div className="cg-rail-avatar" aria-hidden="true">
                  <Image src="/images/travel-concierge.png" alt="" width={64} height={64} sizes="48px" />
                </div>
                <div>
                  <strong>DA NANG DRIVER-GUIDE</strong>
                  <small>PREMIUM CONCIERGE</small>
                </div>
              </div>

              <nav className="cg-rail-tabs" aria-label={t("Concierge workspace", "Không gian tư vấn", "플래너 메뉴")}>
                <button
                  type="button"
                  className={tab === "chat" ? "active" : undefined}
                  aria-current={tab === "chat" ? "page" : undefined}
                  onClick={() => setTab("chat")}
                >
                  <span className="cg-rail-ico"><Icon name="chat" /></span>
                  <span className="cg-rail-copy">
                    <b>{t("CONCIERGE", "TƯ VẤN", "상담")}</b>
                    <small>{t("Guided chat", "Cuộc trò chuyện", "맞춤 대화")}</small>
                  </span>
                </button>
                <button
                  type="button"
                  className={tab === "tours" ? "active" : undefined}
                  aria-current={tab === "tours" ? "page" : undefined}
                  onClick={() => setTab("tours")}
                >
                  <span className="cg-rail-ico"><Icon name="sun" /></span>
                  <span className="cg-rail-copy">
                    <b>{t("TOURS", "TOURS", "투어")}</b>
                    <small>{t("Matched routes", "Đã chọn lọc", "추천 일정")}</small>
                  </span>
                  <span className="cg-count">{matchedTours.length}</span>
                </button>
                <button
                  type="button"
                  className={tab === "services" ? "active" : undefined}
                  aria-current={tab === "services" ? "page" : undefined}
                  onClick={() => setTab("services")}
                >
                  <span className="cg-rail-ico"><Icon name="shield" /></span>
                  <span className="cg-rail-copy">
                    <b>{t("CARS & CARE", "XE & DỊCH VỤ", "차량·지원")}</b>
                    <small>{t("4–16 seats & extras", "Xe riêng & hỗ trợ", "전용 차량·지원")}</small>
                  </span>
                  <span className="cg-count">7</span>
                </button>
                <button
                  type="button"
                  className={tab === "support" ? "active" : undefined}
                  aria-current={tab === "support" ? "page" : undefined}
                  onClick={() => setTab("support")}
                >
                  <span className="cg-rail-ico"><Icon name="wallet" /></span>
                  <span className="cg-rail-copy">
                    <b>{t("CONTACT", "HỖ TRỢ", "문의")}</b>
                    <small>{t("Mr. Lam team", "Liên hệ nhanh", "빠른 연결")}</small>
                  </span>
                </button>
              </nav>

              <div className="cg-rail-status">
                <i aria-hidden="true" />
                <span>{t("Guided trip planner", "Trợ lý dựng lịch trình", "단계별 여행 플래너")}</span>
              </div>
            </aside>

            {/* Right Area: Header + Center Stream + Live Summary */}
            <div className="cg-shell">
              <div className="cg-topbar">
                <div>
                  <small>{t("WELCOME TO YOUR PRIVATE PLANNER", "CHÀO MỪNG ĐẾN VỚI", "프라이빗 여행 플래너")}</small>
                  <h2 id={titleId} ref={heading} tabIndex={-1}>
                    {t("Da Nang Driver-Guide Concierge", "Trợ lý hành trình Da Nang Driver-Guide", "다낭 드라이버 가이드 컨시어지")}
                  </h2>
                </div>
                <div className="cg-topbar-actions">
                  <span className="cg-locale-badge">{locale.toUpperCase()}</span>
                  <button type="button" className="cg-reset" onClick={resetChat}>
                    {t("Reset", "Làm mới", "초기화")}
                  </button>
                  <button
                    type="button"
                    className="cg-close"
                    onClick={closePlanner}
                    aria-label={t("Close concierge", "Đóng trợ lý", "플래너 닫기")}
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="cg-body-grid">
                {/* Center Main Panel */}
                <div className="cg-main">
                  {tab === "chat" ? (
                    <>
                      <div className="cg-main-head">
                        <span>{t("Chat to shape your ideal Central Vietnam journey", "Trò chuyện nhanh để dựng lịch trình hợp gu của bạn", "간단한 대화로 나만의 중부 베트남 여행을 설계해 보세요")}</span>
                      </div>

                      <div className="cg-stream" role="log" aria-live="polite">
                        {messages.map((msg) => (
                          <div key={msg.id} className={`cg-msg cg-msg-${msg.role}`}>
                            {msg.role === "bot" ? (
                              <span className="cg-msg-avatar" aria-hidden="true">
                                <Image src="/images/travel-concierge.png" alt="" width={40} height={40} sizes="36px" />
                              </span>
                            ) : null}
                            <div className="cg-msg-wrap">
                              <div className="cg-bubble">{msg.text}</div>
                              <span className="cg-msg-meta">
                                {msg.role === "bot"
                                  ? t("DA NANG DRIVER-GUIDE • CONCIERGE", "DA NANG DRIVER-GUIDE • TRỢ LÝ", "DA NANG DRIVER-GUIDE • 플래너")
                                  : t("YOU", "BẠN", "고객님")}
                              </span>
                            </div>
                          </div>
                        ))}

                        {/* Interactive Quick-Reply Card embedded inside the chat stream (GoDaNang style) */}
                        <div className="cg-quick-card">
                          <div className="cg-quick-head">
                            <span>✦ {t("QUICK SELECT TO CONTINUE", "CHỌN NHANH ĐỂ TIẾP TỤC", "빠른 선택으로 계속하기")}</span>
                            {stage === "guests" ? (
                              <button type="button" className="cg-skip" onClick={() => setStage("destinations")}>
                                {t("Skip", "Bỏ qua", "건너뛰기")}
                              </button>
                            ) : stage === "style" ? (
                              <button type="button" className="cg-skip" onClick={() => chooseStyle("")}>
                                {t("Skip", "Bỏ qua", "건너뛰기")}
                              </button>
                            ) : null}
                          </div>

                          {stage === "guests" ? (
                            <div className="cg-quick-grid">
                              <button
                                type="button"
                                className="cg-opt-primary"
                                onClick={() => chooseGuests(2, t("2 guests (4-seat Sedan)", "2 người (Xe 4 chỗ)", "2명 (4인승 세단)"))}
                              >
                                <span>{t("2 guests · Private 4-seat car", "2 người · Xe riêng 4 chỗ", "2명 · 4인승 전용 차량")}</span>
                                <Icon name="arrow" />
                              </button>
                              <button
                                type="button"
                                className="cg-opt"
                                onClick={() => chooseGuests(4, t("4 guests (7-seat SUV)", "4 người (Xe 7 chỗ)", "4명 (7인승 차량)"))}
                              >
                                {t("4 guests · 7-seater", "4 người · Xe 7 chỗ", "4명 · 7인승")}
                              </button>
                              <button
                                type="button"
                                className="cg-opt"
                                onClick={() => chooseGuests(6, t("Family of 6 (7-seat SUV)", "Gia đình 6 người (Xe 7 chỗ)", "가족 6명 (7인승 차량)"))}
                              >
                                {t("Family of 6 · 7-seater", "Gia đình 6 người", "가족 6명")}
                              </button>
                              <button
                                type="button"
                                className="cg-opt"
                                onClick={() => chooseGuests(10, t("Group of 8–12 (16-seat Minivan)", "Nhóm 8–12 người (Xe 16 chỗ)", "단체 8~12명 (16인승)"))}
                              >
                                {t("Group 8–12 · 16-seater", "Nhóm 8–12 người (16 chỗ)", "단체 8~12명 (16인승)")}
                              </button>
                            </div>
                          ) : stage === "destinations" ? (
                            <div className="cg-quick-grid">
                              <button
                                type="button"
                                className="cg-opt-primary"
                                onClick={() =>
                                  chooseDestinationPreset(
                                    ["danang", "bana", "hoian", "hue"],
                                    t("Da Nang · Ba Na · Hoi An · Hue (Full highlights)", "Đà Nẵng · Bà Nà · Hội An · Huế (Trọn vẹn)", "다낭 · 바나힐 · 호이안 · 후에 전체 코스"),
                                    "6-day",
                                  )
                                }
                              >
                                <span>{t("Da Nang · Ba Na · Hoi An · Hue", "Đà Nẵng · Bà Nà · Hội An · Huế", "다낭 · 바나힐 · 호이안 · 후에")}</span>
                                <Icon name="arrow" />
                              </button>
                              <button
                                type="button"
                                className="cg-opt"
                                onClick={() =>
                                  chooseDestinationPreset(
                                    ["bana", "hoian"],
                                    t("Golden Bridge & Hoi An Lanterns", "Cầu Vàng & Phố cổ Hội An", "골든브릿지 & 호이안 등불"),
                                    "4-day",
                                  )
                                }
                              >
                                {t("Golden Bridge & Hoi An", "Cầu Vàng & Hội An", "골든브릿지 & 호이안")}
                              </button>
                              <button
                                type="button"
                                className="cg-opt"
                                onClick={() =>
                                  chooseDestinationPreset(
                                    ["hoian"],
                                    t("Peaceful Countryside & Nature Discovery", "Bình yên đồng quê & làng nghề Hội An", "평화로운 전원 & 자연 탐방"),
                                    "countryside",
                                  )
                                }
                              >
                                {t("Countryside & Craft Villages", "Bình yên đồng quê (Mới lạ)", "전원 & 전통 마을 체험")}
                              </button>
                              <button
                                type="button"
                                className="cg-opt"
                                onClick={() =>
                                  chooseDestinationPreset(
                                    ["danang"],
                                    t("Da Nang Private City Tour", "City Tour Đà Nẵng 1 ngày", "다낭 시티 투어 1일"),
                                    "danang",
                                  )
                                }
                              >
                                {t("Da Nang City Tour", "City Tour Đà Nẵng", "다낭 시티 투어")}
                              </button>
                              <div className="cg-multi-row">
                                {DESTINATIONS.map((dest) => {
                                  const active = draft.destinations.includes(dest);
                                  return (
                                    <button
                                      key={dest}
                                      type="button"
                                      className={`cg-chip${active ? " active" : ""}`}
                                      aria-pressed={active}
                                      onClick={() => toggleDestination(dest)}
                                    >
                                      {destinationNames[locale][dest]} {active ? "✓" : "+"}
                                    </button>
                                  );
                                })}
                                {draft.destinations.length > 0 ? (
                                  <button type="button" className="cg-chip confirm" onClick={confirmDestinations}>
                                    {t("Use selected →", "Chốt điểm đã chọn →", "선택 완료 →")}
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          ) : stage === "date" ? (
                            <div className="cg-quick-grid">
                              <button
                                type="button"
                                className={`cg-opt-primary${durationHint === "5-day" ? " is-active" : ""}`}
                                aria-pressed={durationHint === "5-day"}
                                onClick={() => chooseDuration("5-day", t("5 days / 4 nights", "5 ngày 4 đêm", "4박 5일"))}
                              >
                                <span>{t("5 days / 4 nights (Most popular)", "5 ngày 4 đêm (Được chọn nhiều)", "4박 5일 (인기 일정)")}</span>
                                <Icon name="arrow" />
                              </button>
                              <button
                                type="button"
                                className={`cg-opt${durationHint === "6-day" ? " is-active" : ""}`}
                                aria-pressed={durationHint === "6-day"}
                                onClick={() => chooseDuration("6-day", t("6 days / 5 nights", "6 ngày 5 đêm", "5박 6일"))}
                              >
                                {t("6 days / 5 nights", "6 ngày 5 đêm", "5박 6일")}
                              </button>
                              <button
                                type="button"
                                className={`cg-opt${durationHint === "4-day" ? " is-active" : ""}`}
                                aria-pressed={durationHint === "4-day"}
                                onClick={() => chooseDuration("4-day", t("4 days / 3 nights", "4 ngày 3 đêm", "3박 4일"))}
                              >
                                {t("4 days / 3 nights", "4 ngày 3 đêm", "3박 4일")}
                              </button>
                              <button
                                type="button"
                                className={`cg-opt${durationHint === "2-day" ? " is-active" : ""}`}
                                aria-pressed={durationHint === "2-day"}
                                onClick={() => chooseDuration("2-day", t("2 days / 1 night", "2 ngày 1 đêm", "1박 2일"))}
                              >
                                {t("2 days / 1 night", "2 ngày 1 đêm", "1박 2일")}
                              </button>
                              <div className="cg-date-row">
                                <label>
                                  <span>{t("Preferred departure date", "Chọn ngày khởi hành dự kiến", "희망 출발일 선택")}</span>
                                  <input
                                    type="date"
                                    min={minDate}
                                    value={draft.date}
                                    onChange={(event) => {
                                      setError("");
                                      setDraft((prev) => ({ ...prev, date: event.target.value }));
                                    }}
                                  />
                                </label>
                                <button type="button" className="cg-date-btn" onClick={confirmDate}>
                                  {t("Confirm date", "Xác nhận ngày", "날짜 확인")} <Icon name="arrow" />
                                </button>
                              </div>
                            </div>
                          ) : stage === "style" ? (
                            <div className="cg-quick-grid">
                              <button type="button" className="cg-opt-primary" onClick={() => chooseStyle(styles[0])}>
                                <span>{styles[0]}</span>
                                <Icon name="arrow" />
                              </button>
                              {styles.slice(1).map((styleOption) => (
                                <button key={styleOption} type="button" className="cg-opt" onClick={() => chooseStyle(styleOption)}>
                                  {styleOption}
                                </button>
                              ))}
                              <div className="cg-multi-row">
                                <span className="cg-sub-label">{t("Guide language (optional):", "Ngôn ngữ HDV (tùy chọn):", "희망 가이드 언어 (선택):")}</span>
                                {langChips.map((lang) => (
                                  <button
                                    key={lang}
                                    type="button"
                                    className={`cg-chip${draft.language === lang ? " active" : ""}`}
                                    aria-pressed={draft.language === lang}
                                    onClick={() => setDraft((prev) => ({ ...prev, language: prev.language === lang ? "" : lang }))}
                                  >
                                    {lang}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="cg-quick-grid">
                              <button type="button" className="cg-opt-primary" disabled={!prefill} onClick={() => finishAndTransfer()}>
                                <span>{t("Send to booking form", "Chuyển vào form đặt dịch vụ", "예약 양식으로 보내기")}</span>
                                <Icon name="arrow" />
                              </button>
                              <button type="button" className="cg-opt" onClick={() => setTab("tours")}>
                                {t(`View ${matchedTours.length} matched tours`, `Xem ${matchedTours.length} tour phù hợp`, `추천 투어 ${matchedTours.length}개 보기`)}
                              </button>
                              <a className="cg-opt" href={waHref} target="_blank" rel="noopener noreferrer">
                                WhatsApp Mr. Lam ↗
                              </a>
                            </div>
                          )}
                        </div>

                        {error ? (
                          <p className="cg-error" role="alert">
                            {error}
                          </p>
                        ) : null}
                        <div ref={streamEnd} />
                      </div>

                      <form className="cg-composer" onSubmit={handleChatInputSubmit}>
                        <input
                          value={inputValue}
                          maxLength={600}
                          onChange={(event) => setInputValue(event.target.value)}
                          placeholder={composerPlaceholder[stage]}
                          aria-label={t("Message your travel concierge", "Nhập nhu cầu chuyến đi", "여행 요청 입력")}
                        />
                        <button type="submit" aria-label={t("Send message", "Gửi", "보내기")}>
                          <Icon name="arrow" />
                        </button>
                      </form>
                    </>
                  ) : tab === "tours" ? (
                    <div className="cg-pane-scroll">
                      <div className="cg-main-head">
                        <span>{t("Matched private tours from our live catalog", "Các hành trình riêng phù hợp với nhu cầu của bạn", "고객님께 어울리는 프라이빗 투어")}</span>
                      </div>
                      <div className="cg-tour-list">
                        {matchedTours.map((tour) => (
                          <article key={tour.id} className="cg-tour-card">
                            <div className="cg-tour-thumb">
                              <Image src={`/images/${tour.image}`} alt={tour.name} fill sizes="140px" />
                              <span>{tour.duration}</span>
                            </div>
                            <div className="cg-tour-info">
                              <h3>{tour.name}</h3>
                              <p>{tour.description}</p>
                              <div className="cg-tour-actions">
                                <Link href={href(locale, "tours", `/${tour.id}`)} onClick={closePlanner}>
                                  {t("View details", "Xem chi tiết", "자세히 보기")} ↗
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTourId(tour.id);
                                    if (prefill) {
                                      finishAndTransfer(tour.id);
                                    } else {
                                      setTab("chat");
                                      setStage(isTravelDate(draft.date, minDate) ? "done" : "date");
                                      pushMessages({
                                        role: "bot",
                                        text: t(
                                          `Selected “${tour.name}”! Pick your travel date below so we can prepare your quote.`,
                                          `Đã chọn “${tour.name}”! Anh/chị chọn ngày đi dự kiến để chuyển xuống form đặt dịch vụ nhé.`,
                                          `“${tour.name}” 일정을 선택했습니다! 출발 날짜를 선택해 주세요.`,
                                        ),
                                      });
                                    }
                                  }}
                                >
                                  {t("Select tour", "Chọn tour này", "이 투어 선택")} →
                                </button>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  ) : tab === "services" ? (
                    <div className="cg-pane-scroll">
                      <div className="cg-main-head">
                        <span>{t("Private fleet (4–16 seats) & 7 travel support services", "Xe riêng 4–16 chỗ & 7 dịch vụ đồng hành", "전용 차량(4~16인승) 및 7가지 여행 지원")}</span>
                      </div>
                      <div className="cg-service-grid">
                        {[
                          [t("4-seat Sedan", "Xe 4 chỗ · Sedan", "4인승 세단"), t("Ideal for 1–3 guests + luggage", "Phù hợp 1–3 khách & hành lý", "1~3인 + 수하물 추천"), recommendedSeats === "4"],
                          [t("7-seat SUV / MPV", "Xe 7 chỗ · SUV / MPV", "7인승 SUV / MPV"), t("Ideal for 4–6 guests & families", "Phù hợp gia đình 4–6 khách", "4~6인 가족 추천"), recommendedSeats === "7"],
                          [t("16-seat Minivan", "Xe 16 chỗ · Minivan", "16인승 미니밴"), t("Ideal for 7–15 guests & groups", "Phù hợp đoàn 7–15 khách", "7~15인 단체 추천"), recommendedSeats === "16"],
                        ].map(([label, desc, active]) => (
                          <div key={label as string} className={`cg-car-card${active ? " match" : ""}`}>
                            <strong>{label as string}</strong>
                            <small>{desc as string}</small>
                            {active ? <em>{t("Recommended for your group", "Phù hợp nhóm của bạn", "현재 인원 추천")}</em> : null}
                          </div>
                        ))}
                      </div>
                      <ul className="cg-extras-list">
                        {[
                          t("Driver-guide with 15+ years experience (English-speaking; other languages on request)", "Tài xế kiêm hướng dẫn viên trên 15 năm kinh nghiệm (giao tiếp tiếng Anh; hỗ trợ ngôn ngữ khác theo yêu cầu)", "15년+ 경력 영어 소통 드라이버 가이드 (타 언어 요청 가능)"),
                          t("Airport transfers & hotel pick-up/drop-off", "Đưa đón sân bay Đà Nẵng & đón trả tận khách sạn", "다낭 공항 픽업 · 호텔 왕복 이동"),
                          t("Attraction ticket consultation & booking support", "Hỗ trợ đặt vé tham quan & trải nghiệm", "관광지 티켓 예약 지원"),
                          t("Hotel & resort booking consultation", "Hỗ trợ tư vấn & đặt phòng khách sạn", "호텔 · 리조트 예약 상담"),
                          t("Domestic flights & train tickets support", "Hỗ trợ đặt vé máy bay & tàu lửa", "항공권 · 기차표 예약 지원"),
                          t("Visa extension consultation (case by case)", "Tư vấn hỗ trợ gia hạn visa theo từng trường hợp", "비자 연장 상담 지원"),
                        ].map((item) => (
                          <li key={item}>✦ {item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="cg-pane-scroll">
                      <div className="cg-main-head">
                        <span>{t("Speak directly with Mr. Lam's local team", "Liên hệ trực tiếp đội ngũ anh Lâm (15+ năm kinh nghiệm)", "람 기사님 현지 팀에 바로 문의하기")}</span>
                      </div>
                      <div className="cg-support-cards">
                        <a href={waHref} target="_blank" rel="noopener noreferrer" className="cg-support-item">
                          <strong>WhatsApp · {phoneDisplay}</strong>
                          <small>{t("Send your trip brief directly to Mr. Lam", "Gửi trực tiếp bản phác thảo qua WhatsApp anh Lâm", "WhatsApp으로 여행 초안 바로 보내기")}</small>
                        </a>
                        <a href={zalo} target="_blank" rel="noopener noreferrer" className="cg-support-item">
                          <strong>Zalo · {phoneDisplay}</strong>
                          <small>{t("Fast messaging for Vietnam travellers", "Nhắn Zalo tư vấn nhanh lịch trình & báo giá", "Zalo 빠른 상담")}</small>
                        </a>
                        <a href={phone} className="cg-support-item">
                          <strong>{t("Call", "Gọi trực tiếp", "전화 문의")} · {phoneDisplay}</strong>
                          <small>{t("Da Nang – Hoi An – Hue Private Driver-Guide", "Hỗ trợ tư vấn miễn phí · Không đặt cọc", "무료 상담 · 선금 없음")}</small>
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Live Trip Summary Panel (GoDaNang style) */}
                <aside className="cg-summary">
                  <div className="cg-summary-head">
                    <span>✦ {t("TRIP SUMMARY", "TÓM TẮT YÊU CẦU", "여행 요청 요약")}</span>
                  </div>
                  <div className="cg-summary-rows">
                    <div className="cg-srow">
                      <span>{t("STATUS", "TRẠNG THÁI", "상태")}</span>
                      <strong className={prefill ? "ready" : undefined}>
                        {prefill ? t("Ready to quote", "Sẵn sàng gửi", "견적 가능") : t("Building brief", "Đang hoàn thiện", "작성 중")}
                      </strong>
                    </div>
                    {guestsTouched || draft.destinations.length || draft.date || draft.style ? (
                      <>
                        {guestsTouched ? (
                          <div className="cg-srow">
                            <span>{t("GROUP & CAR", "NHÓM & XE", "인원·차량")}</span>
                            <strong>{draft.guests} {t("guests", "khách", "명")} · {recommendedSeats} {t("seats", "chỗ", "인승")}</strong>
                          </div>
                        ) : null}
                        {draft.destinations.length ? (
                          <div className="cg-srow">
                            <span>{t("PLACES", "ĐIỂM ĐẾN", "여행지")}</span>
                            <strong>{draft.destinations.map((d) => destinationNames[locale][d]).join(" · ")}</strong>
                          </div>
                        ) : null}
                        {isTravelDate(draft.date, minDate) ? (
                          <div className="cg-srow">
                            <span>{t("DATE", "NGÀY ĐI", "출발일")}</span>
                            <strong>{draft.date}</strong>
                          </div>
                        ) : null}
                        {draft.style ? (
                          <div className="cg-srow">
                            <span>{t("STYLE", "PHONG CÁCH", "스타일")}</span>
                            <strong>{draft.style}</strong>
                          </div>
                        ) : null}
                        {draft.language ? (
                          <div className="cg-srow">
                            <span>{t("GUIDE", "HDV", "가이드")}</span>
                            <strong>{draft.language}</strong>
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <p className="cg-summary-empty">
                        {t(
                          "Pick quick options or type in the chat to build your bespoke trip summary.",
                          "Chưa có tiêu chí nào được chọn. Chọn nhanh hoặc nhập vào khung chat để bắt đầu dựng lịch nhé.",
                          "빠른 선택 버튼을 누르거나 채팅창에 입력해 맞춤 여행 요약을 시작해 보세요.",
                        )}
                      </p>
                    )}
                    <div className="cg-srow progress">
                      <span>{t("PROGRESS", "TIẾN ĐỘ", "진행 단계")}</span>
                      <strong className="mint">{stageLabel[stage]}</strong>
                    </div>
                  </div>

                  <p className="cg-summary-note">
                    {t(
                      "Free consultation brief — itinerary, vehicle & price are confirmed personally. No deposit.",
                      "Hồ sơ tư vấn miễn phí — lịch trình, xe và báo giá được anh Lâm xác nhận riêng. Không đặt cọc.",
                      "무료 상담 초안입니다. 최종 일정과 가격은 담당자 확인 후 안내되며 선금이 없습니다.",
                    )}
                  </p>

                  <button
                    type="button"
                    className="cg-summary-cta"
                    disabled={!prefill}
                    onClick={() => finishAndTransfer()}
                  >
                    {t("Complete in booking form", "Chuyển vào form đặt dịch vụ", "예약 양식으로 보내기")} <Icon name="arrow" />
                  </button>
                </aside>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      <div className="concierge-launcher-row">
        {!minimized && !open ? (
          <button type="button" className="concierge-caption" onClick={() => openPlanner()}>
            {t("Premium Concierge", "Trợ lý hành trình", "맞춤 여행 플래너")}
            <small>{t("Private & tailor-made", "Tư vấn & dựng lịch riêng", "프라이빗 맞춤 설계")}</small>
          </button>
        ) : null}
        <button
          ref={launcher}
          type="button"
          className="concierge-launcher"
          aria-label={t("Open your travel concierge", "Mở trợ lý thiết kế hành trình", "여행 플래너 열기")}
          aria-expanded={open}
          aria-controls={open ? `${titleId}-panel` : undefined}
          onClick={() => (open ? closePlanner() : openPlanner())}
        >
          <span className="concierge-coin" aria-hidden="true">
            <span className="coin-face coin-logo">
              <Image src="/images/logo.webp" alt="" width={96} height={96} sizes="88px" />
            </span>
            <span className="coin-face coin-guide">
              <Image src="/images/travel-concierge.png" alt="" width={120} height={120} sizes="110px" />
            </span>
          </span>
          <span className="concierge-chat-mark" aria-hidden="true">
            <Icon name="chat" />
          </span>
        </button>
        {!open && !minimized ? (
          <button
            type="button"
            className="concierge-minimize"
            aria-label={t("Minimize concierge", "Thu gọn trợ lý", "플래너 최소화")}
            onClick={() => {
              setMinimized(true);
              dismissGreeting();
            }}
          >
            −
          </button>
        ) : null}
      </div>
    </div>
  );
}
