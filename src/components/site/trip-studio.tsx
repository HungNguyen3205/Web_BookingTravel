"use client";

import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import { startTransition, useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitBooking, type BookingState } from "@/app/[lang]/actions";
import { translator, type Locale } from "@/lib/i18n";
import {
  createBookingPrefill,
  destinationNames,
  DESTINATIONS,
  FOCUS_STUDIO_EVENT,
  guideLanguageSuggestions,
  isTravelDate,
  mergeTripNotes,
  parseTripPrompt,
  PREFILL_BOOKING_EVENT,
  serviceForTrip,
  travelStyleOptions,
  vehicleForGuests,
  type BookingPrefill,
  type Destination,
  type TripDraft,
} from "@/lib/trip-planner";
import { Icon } from "./icons";

type ServiceOption = { id: string; label: string; type: string };

type Props = {
  locale: Locale;
  minDate: string;
  services: ServiceOption[];
  whatsapp: string;
  zalo: string;
  phone: string;
};

const POSTCARDS: { id: Destination; image: string; label: Record<Locale, string> }[] = [
  { id: "bana", image: "places/ba-na-hills.jpg", label: { vi: "Cầu Vàng", en: "Golden Bridge", ko: "골든브릿지" } },
  { id: "hoian", image: "places/hoi-an.jpg", label: { vi: "Phố cổ Hội An", en: "Hoi An", ko: "호이안" } },
  { id: "hue", image: "places/hue.jpg", label: { vi: "Cố đô Huế", en: "Imperial Hue", ko: "후에 황궁" } },
];

function buildManualBrief(
  draft: TripDraft,
  destinationText: string,
  locale: Locale,
) {
  const labels = {
    vi: ["Bản phác thảo chuyến đi", "Điểm muốn ghé", "Ngày đi", "Số khách", "Phong cách", "Ngôn ngữ HDV mong muốn (cần xác nhận)", "Mong muốn thêm"],
    en: ["Trip planning brief", "Places to visit", "Travel date", "Guests", "Travel style", "Preferred guide language (subject to confirmation)", "Other wishes"],
    ko: ["여행 계획 초안", "희망 여행지", "여행 날짜", "인원", "여행 스타일", "희망 가이드 언어 (확인 필요)", "추가 요청"],
  }[locale];
  const values = [
    destinationText,
    draft.date,
    String(draft.guests),
    draft.style.slice(0, 120),
    draft.language.slice(0, 120),
    draft.prompt.trim().slice(0, 800),
  ];
  return [labels[0], ...values.map((value, i) => `${labels[i + 1]}: ${value || "—"}`)].join("\n");
}

export function TripStudio({ locale, minDate, services, whatsapp, zalo, phone }: Props) {
  const t = translator(locale);
  const [state, action, pending] = useActionState<BookingState, FormData>(submitBooking, { status: "idle" });
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [smartHint, setSmartHint] = useState("");
  const [plannerApplied, setPlannerApplied] = useState(false);

  const [draft, setDraft] = useState<TripDraft>({
    destinations: [],
    date: "",
    guests: 2,
    style: "",
    language: "",
    prompt: "",
  });
  const [serviceId, setServiceId] = useState("");
  const [time, setTime] = useState("");
  const [vehicle, setVehicle] = useState<"4" | "7" | "16">("4");
  const [customDestination, setCustomDestination] = useState("");
  const [pickup, setPickup] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [nationality, setNationality] = useState("");
  const [guestNotes, setGuestNotes] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const nameInputRef = useRef<HTMLInputElement>(null);
  const activeTourIds = useMemo(() => services.filter((s) => s.type === "tour").map((s) => s.id), [services]);

  const effectiveServiceId = useMemo(() => {
    if (serviceId && services.some((s) => s.id === serviceId)) return serviceId;
    if (draft.destinations.length > 0) return serviceForTrip(draft.destinations, activeTourIds) ?? "";
    return "";
  }, [serviceId, services, draft.destinations, activeTourIds]);

  const effectiveDestination = useMemo(() => {
    if (draft.destinations.length > 0) {
      return draft.destinations.map((id) => destinationNames[locale][id]).join(" · ");
    }
    return customDestination.trim();
  }, [draft.destinations, customDestination, locale]);

  const dateValid = isTravelDate(draft.date, minDate);
  const guestsValid = Number.isInteger(draft.guests) && draft.guests >= 1 && draft.guests <= 15;
  const recommendedVehicle = guestsValid ? vehicleForGuests(draft.guests) : null;
  const vehicleSeats = Number(vehicle);
  const seatsValid = guestsValid && draft.guests <= vehicleSeats - 1;

  const prefill = useMemo(
    () => createBookingPrefill(draft, activeTourIds, locale, minDate),
    [draft, activeTourIds, locale, minDate],
  );

  // Sync vehicle up automatically when guests exceed current vehicle capacity.
  const updateGuests = useCallback((nextGuests: number) => {
    setError("");
    setDraft((prev) => ({ ...prev, guests: nextGuests }));
    if (Number.isInteger(nextGuests) && nextGuests >= 1 && nextGuests <= 15) {
      const needed = vehicleForGuests(nextGuests);
      setVehicle((curr) => (Number(curr) - 1 < nextGuests ? needed : curr));
    }
  }, []);

  const applyPrompt = useCallback(
    (rawPrompt?: string) => {
      setError("");
      setPlannerApplied(false);
      const clean = rawPrompt?.trim().slice(0, 800) ?? "";
      if (!clean) {
        setSmartHint("");
        return;
      }
      const parsed = parseTripPrompt(clean, locale);
      setDraft((prev) => ({
        ...prev,
        prompt: clean,
        destinations: parsed.destinations.length ? parsed.destinations : prev.destinations,
        guests: parsed.guests ?? prev.guests,
        style: parsed.style ?? prev.style,
        language: parsed.language ?? prev.language,
      }));
      if (parsed.guests) {
        setVehicle(vehicleForGuests(parsed.guests));
      }
      if (parsed.destinations.length) {
        const matched = serviceForTrip(parsed.destinations, activeTourIds);
        if (matched) setServiceId(matched);
        const names = parsed.destinations.map((id) => destinationNames[locale][id]).join(" · ");
        setSmartHint(
          t(
            `Detected ${names}${parsed.guests ? ` for ${parsed.guests} guests` : ""}. Pick your date to continue!`,
            `Đã nhận diện ${names}${parsed.guests ? ` cho ${parsed.guests} khách` : ""}. Chọn thêm ngày đi để hoàn thiện nhé!`,
            `${names}${parsed.guests ? ` (${parsed.guests}명)` : ""} 일정이 자동 반영되었습니다. 날짜만 선택해 주세요!`,
          ),
        );
        setStep(1);
      } else {
        setSmartHint("");
        setStep(0);
      }
    },
    [activeTourIds, locale, t],
  );

  // Listen for Hero Smart Prompt / Header CTA -> focus Studio
  useEffect(() => {
    const onFocus = (event: Event) => {
      const prompt = (event as CustomEvent<{ prompt?: string }>).detail?.prompt;
      applyPrompt(prompt);
    };
    window.addEventListener(FOCUS_STUDIO_EVENT, onFocus);
    return () => window.removeEventListener(FOCUS_STUDIO_EVENT, onFocus);
  }, [applyPrompt]);

  // Listen for Floating 3D Concierge -> prefill Studio & jump to Contact step without losing personal info/notes
  useEffect(() => {
    const onPrefill = (event: Event) => {
      const detail = (
        event as CustomEvent<BookingPrefill & { destinations?: Destination[]; style?: string; language?: string }>
      ).detail;
      if (!detail || !services.some((s) => s.id === detail.serviceId)) return;
      setServiceId(detail.serviceId);
      setVehicle(detail.vehicle);
      setCustomDestination(detail.destination);
      setDraft((prev) => ({
        ...prev,
        destinations: detail.destinations?.length ? detail.destinations : prev.destinations,
        date: detail.date,
        guests: detail.guests,
        style: detail.style || prev.style,
        language: detail.language || prev.language,
      }));
      setGuestNotes((prev) => mergeTripNotes(prev, detail.notes));
      setPlannerApplied(true);
      setError("");
      setStep(3);
      window.setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 80);
    };
    window.addEventListener(PREFILL_BOOKING_EVENT, onPrefill);
    return () => window.removeEventListener(PREFILL_BOOKING_EVENT, onPrefill);
  }, [services]);

  // Listen for [data-book] / [data-vehicle] buttons anywhere on the homepage (5-day journey, Fleet, VietRoutes)
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element | null)?.closest<HTMLElement>("[data-book], [data-vehicle]");
      if (!button) return;
      if (button.dataset.book && services.some((s) => s.id === button.dataset.book)) {
        setServiceId(button.dataset.book);
      }
      if (button.dataset.vehicle && ["4", "7", "16"].includes(button.dataset.vehicle)) {
        setServiceId((curr) => curr || (services.some((s) => s.id === "private-car") ? "private-car" : curr));
        setVehicle(button.dataset.vehicle as "4" | "7" | "16");
      }
      setError("");
      setStep(1);
      document.getElementById("booking")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
      });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [services]);

  // Reset form fields after successful submission (keeping success message visible)
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.status === "success") {
      setDraft({ destinations: [], date: "", guests: 2, style: "", language: "", prompt: "" });
      setServiceId("");
      setTime("");
      setVehicle("4");
      setCustomDestination("");
      setPickup("");
      setName("");
      setContact("");
      setNationality("");
      setGuestNotes("");
      setPlannerApplied(false);
      setSmartHint("");
    }
  }

  const completion = useMemo(() => {
    if (state.status === "success") return 100;
    let pct = 0;
    if (draft.destinations.length > 0 || effectiveServiceId) pct += 25;
    if (dateValid && guestsValid && seatsValid) pct += 25;
    if (draft.style || draft.language || draft.prompt.trim() || step >= 3) pct += 20;
    if (pickup.trim() && name.trim() && contact.trim()) pct += 30;
    else if (pickup.trim() || name.trim() || contact.trim()) pct += 15;
    return Math.min(100, pct);
  }, [state.status, draft.destinations.length, effectiveServiceId, dateValid, guestsValid, seatsValid, draft.style, draft.language, draft.prompt, step, pickup, name, contact]);

  const toggleDestination = (destination: Destination) => {
    setError("");
    setDraft((prev) => {
      const nextDestinations = prev.destinations.includes(destination)
        ? prev.destinations.filter((v) => v !== destination)
        : [...prev.destinations, destination];
      const matched = nextDestinations.length ? serviceForTrip(nextDestinations, activeTourIds) : undefined;
      if (matched) setServiceId(matched);
      return { ...prev, destinations: nextDestinations };
    });
  };

  function validateUpTo(targetStep: number): boolean {
    if (targetStep >= 1 && draft.destinations.length === 0 && !effectiveServiceId) {
      setError(t("Choose at least one destination or service.", "Anh/chị chọn ít nhất một điểm đến hoặc dịch vụ nhé.", "여행지 또는 서비스를 하나 이상 선택해 주세요."));
      setStep(0);
      return false;
    }
    if (targetStep >= 2) {
      if (!dateValid || !guestsValid) {
        setError(t("Choose a valid date from today onwards and 1–15 guests.", "Vui lòng chọn ngày từ hôm nay và số khách từ 1–15.", "오늘 이후 날짜와 1~15명의 인원을 선택해 주세요."));
        setStep(1);
        return false;
      }
      if (!seatsValid) {
        setError(t("Selected vehicle does not have enough seats for your group and driver.", "Loại xe đang chọn chưa đủ chỗ cho đoàn và tài xế.", "선택한 차량의 좌석이 부족합니다."));
        setStep(1);
        return false;
      }
    }
    setError("");
    return true;
  }

  function handleNext() {
    const nextStep = Math.min(step + 1, 3);
    if (!validateUpTo(nextStep)) return;
    setStep(nextStep);
    if (nextStep === 3) {
      window.setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 80);
    }
  }

  function handleJump(target: number) {
    if (target <= step) {
      setError("");
      setStep(target);
      return;
    }
    if (!validateUpTo(target)) return;
    setStep(target);
  }

  const composedNotes = useMemo(() => {
    const hasBriefDetails = Boolean(draft.destinations.length || draft.style || draft.language || draft.prompt.trim());
    if (!hasBriefDetails) return guestNotes.trim();
    const brief = prefill?.notes ?? buildManualBrief(draft, effectiveDestination, locale);
    return mergeTripNotes(guestNotes.trim(), brief).slice(0, 2000);
  }, [draft, guestNotes, prefill, effectiveDestination, locale]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateUpTo(3)) return;
    if (!effectiveServiceId) {
      setError(t("Please choose a service.", "Vui lòng chọn dịch vụ.", "서비스를 선택해 주세요."));
      setStep(0);
      return;
    }
    if (!pickup.trim()) {
      setError(t("Please enter a pickup location.", "Vui lòng nhập điểm đón.", "픽업 장소를 입력해 주세요."));
      return;
    }
    if (!name.trim() || !contact.trim()) {
      setError(t("Please enter your name and email / WhatsApp.", "Vui lòng nhập họ tên và email / WhatsApp.", "이름과 이메일 / WhatsApp을 입력해 주세요."));
      return;
    }
    setError("");
    const data = new FormData();
    data.set("serviceId", effectiveServiceId);
    data.set("date", draft.date);
    data.set("time", time);
    data.set("guests", String(draft.guests));
    data.set("vehicle", vehicle);
    data.set("pickup", pickup.trim());
    data.set("destination", effectiveDestination);
    data.set("name", name.trim());
    data.set("contact", contact.trim());
    data.set("nationality", nationality.trim());
    data.set("notes", composedNotes);
    data.set("website", honeypot);
    startTransition(() => action(data));
  }

  const serverErrors: Record<string, string> = {
    service: t("Please choose a service.", "Vui lòng chọn dịch vụ.", "서비스를 선택해 주세요."),
    date: t("Please choose a valid future date.", "Vui lòng chọn ngày đi hợp lệ trong tương lai.", "오늘 이후의 날짜를 선택해 주세요."),
    guests: t("Guests must be between 1 and 15.", "Số khách từ 1 đến 15.", "인원은 1~15명이어야 합니다."),
    seats: t("This vehicle does not have enough seats for your group.", "Xe này không đủ chỗ cho đoàn của bạn.", "선택한 차량의 좌석이 부족합니다."),
    pickup: t("Please enter a pickup location.", "Vui lòng nhập điểm đón.", "픽업 장소를 입력해 주세요."),
    contact: t("Please enter your name and email / WhatsApp.", "Vui lòng nhập họ tên và email / WhatsApp.", "이름과 이메일 / WhatsApp을 입력해 주세요."),
    invalid: t("Please check the form and try again.", "Vui lòng kiểm tra lại thông tin.", "입력 내용을 확인 후 다시 시도해 주세요."),
    rate: t("Too many requests — please try again in a few minutes.", "Bạn gửi quá nhiều lần, vui lòng thử lại sau ít phút.", "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요."),
    server: t("Something went wrong. Please message us on WhatsApp.", "Có lỗi xảy ra. Vui lòng nhắn WhatsApp cho chúng tôi.", "오류가 발생했습니다. WhatsApp으로 연락해 주세요."),
  };

  const selectedServiceLabel = services.find((s) => s.id === effectiveServiceId)?.label ?? "";

  const guideSpeech = useMemo(() => {
    if (state.status === "success") {
      return t(
        `Request ${state.reference} received! Mr. Lam's team will review your brief and send a bespoke itinerary and quote shortly.`,
        `Đã tiếp nhận yêu cầu ${state.reference}! Đội ngũ anh Lâm sẽ xem hồ sơ và gửi lịch trình kèm báo giá riêng cho anh/chị sớm nhất.`,
        `예약 요청(${state.reference})이 접수되었습니다! 람 기사님 팀이 확인 후 맞춤 일정과 견적을 안내해 드립니다.`,
      );
    }
    if (smartHint && step === 1) return smartHint;
    if (step === 0) {
      if (draft.destinations.length > 0) {
        const names = draft.destinations.map((id) => destinationNames[locale][id]).join(" · ");
        return t(
          `Great choice! ${names} makes a wonderful private route. Tap Continue to pick your date and group size.`,
          `Lựa chọn rất đẹp! Cung đường ${names} đi xe riêng cực kỳ thoải mái. Bấm Tiếp tục để chọn ngày và số khách nhé!`,
          `멋진 선택이에요! ${names} 코스는 단독 차량으로 여유롭게 즐기기 좋습니다. 다음 단계에서 날짜와 인원을 선택해 주세요.`,
        );
      }
      if (selectedServiceLabel) {
        return t(
          `Selected "${selectedServiceLabel}". Add destinations or tap Continue to pick your travel date.`,
          `Đã chọn "${selectedServiceLabel}". Anh/chị có thể thêm điểm ghé hoặc bấm Tiếp tục để chọn ngày đi nhé!`,
          `"${selectedServiceLabel}" 서비스가 선택되었습니다. 다음 단계에서 날짜와 인원을 입력해 주세요.`,
        );
      }
      return t(
        "Hello! Pick the places you want to explore — or tap any postcard next to me to start your private booking.",
        "Xin chào anh/chị! Chọn điểm muốn ghé hoặc bấm thẳng vào thẻ ảnh bên cạnh để bắt đầu đặt dịch vụ riêng nhé.",
        "안녕하세요! 가고 싶은 여행지를 고르거나 옆의 사진 카드를 눌러 단독 여행 문의를 시작해 보세요.",
      );
    }
    if (step === 1) {
      if (recommendedVehicle) {
        return t(
          `For ${draft.guests} ${draft.guests === 1 ? "guest" : "guests"}, we suggest a private ${recommendedVehicle}-seater (driver seat included).`,
          `Với ${draft.guests} khách, đội ngũ gợi ý xe riêng ${recommendedVehicle} chỗ rộng rãi (đã tính ghế tài xế). Chọn ngày khởi hành dự kiến nhé!`,
          `${draft.guests}명 일행에는 기사님 좌석을 포함해 넉넉한 ${recommendedVehicle}인승 전용 차량을 추천드려요.`,
        );
      }
      return t(
        "Tell us your travel date and group size (1–15 guests) so we match the right private vehicle.",
        "Cho chúng tôi biết ngày đi và số khách (1–15 người) để sắp xếp loại xe riêng phù hợp nhất.",
        "여행 날짜와 인원(1~15명)을 알려주시면 가장 편안한 차량을 맞춰 드립니다.",
      );
    }
    if (step === 2) {
      return t(
        "Share your travel pace and preferred guide language — Mr. Lam's team will fine-tune timing and photo stops.",
        "Chọn gu du lịch và ngôn ngữ HDV mong muốn để anh Lâm tối ưu giờ đi, điểm dừng chụp ảnh và quán ngon bản địa.",
        "원하시는 여행 스타일과 가이드 언어를 선택하시면 람 기사님 팀이 최적의 시간표와 사진 명소를 맞춰 드립니다.",
      );
    }
    return t(
      "Almost done! Add your pickup location and contact details so our team can send your personal itinerary & quote. No deposit required.",
      "Gần xong rồi! Anh/chị bổ sung điểm đón và thông tin liên hệ để đội ngũ gửi lịch trình và báo giá riêng. Không cần đặt cọc.",
      "거의 다 되었습니다! 픽업 장소와 연락처를 남겨주시면 맞춤 일정과 견적을 보내드립니다. 선금은 필요 없습니다.",
    );
  }, [state, smartHint, step, draft.destinations, draft.guests, recommendedVehicle, selectedServiceLabel, locale, t]);

  const stepTabs = [
    ["01", t("Places", "Điểm đến", "여행지")],
    ["02", t("Date & car", "Ngày & xe", "날짜·차량")],
    ["03", t("Style & HDV", "Gu & HDV", "취향·가이드")],
    ["04", t("Contact", "Liên hệ & gửi", "연락처·요청")],
  ] as const;

  const styles = travelStyleOptions[locale];
  const langOptions = guideLanguageSuggestions[locale];
  const vehicleLabel =
    vehicle === "4"
      ? t("4-seater Sedan", "Xe 4 chỗ · Sedan", "4인승 세단")
      : vehicle === "7"
        ? t("7-seater SUV / MPV", "Xe 7 chỗ · SUV/MPV", "7인승 SUV/MPV")
        : t("16-seater Minivan", "Xe 16 chỗ · Minivan", "16인승 미니밴");

  const unsetText = t("Not set yet", "Chưa chọn", "미선택");

  return (
    <section className="trip-studio-sec" id="booking" data-trip-studio aria-labelledby="studio-heading">
      <div className="trip-studio">
        {/* Left column: Living 3D Guide Stage */}
        <div className="studio-intro">
          <p className="studio-badge">
            <span aria-hidden="true">✦</span>{" "}
            {t("FREE CONSULTATION · NO DEPOSIT", "TƯ VẤN LỊCH TRÌNH MIỄN PHÍ · KHÔNG CỌC", "무료 일정 상담 · 선금 없음")}
          </p>
          <h2 id="studio-heading">
            {t("Tell us your dream trip.", "Kể chúng tôi nghe chuyến đi.", "원하는 여행을 들려주세요.")}{" "}
            <em>{t("Book your private route.", "Đặt lịch riêng hợp gu.", "단독 맞춤 여행 예약.")}</em>
          </h2>
          <p className="studio-lead">
            {t(
              "Pick each detail step by step — our local planner adapts live and sends your request straight to Mr. Lam's team for a personalized quote.",
              "Điền từng ý ngắn, trợ lý hành trình phản hồi ngay trên màn hình và gửi yêu cầu đặt dịch vụ trực tiếp đến đội ngũ anh Lâm — không đặt cọc, thanh toán ngày cuối.",
              "단계별로 간단히 선택하시면 화면에서 바로 반영되어 람 기사님 팀으로 맞춤 예약 요청이 접수됩니다. 선금 없이 마지막 날 결제하세요.",
            )}
          </p>

          <div className="studio-stage">
            <span className="studio-status">
              <i aria-hidden="true" />
              {state.status === "success"
                ? t("REQUEST SENT", "ĐÃ GỬI YÊU CẦU", "접수 완료")
                : step === 3
                  ? t("READY TO SEND", "SẴN SÀNG GỬI", "전송 준비 완료")
                  : t("GUIDED PLANNER", "ĐANG LẮNG NGHE", "일정 설계 중")}
            </span>

            <div className="studio-speech" role="status" aria-live="polite">
              <span className="studio-speech-head">
                <span aria-hidden="true">👋</span>{" "}
                {t("TRAVEL CONCIERGE", "TRỢ LÝ HÀNH TRÌNH", "여행 플래너")}
              </span>
              <p>{guideSpeech}</p>
            </div>

            <div className="studio-stage-visual">
              <div className="studio-postcards" role="group" aria-label={t("Quick destination postcards", "Chọn nhanh điểm đến bằng ảnh", "사진으로 여행지 선택")}>
                {POSTCARDS.map((card, idx) => {
                  const selected = draft.destinations.includes(card.id);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      className={`studio-postcard pc-${idx + 1}${selected ? " selected" : ""}`}
                      aria-pressed={selected}
                      onClick={() => toggleDestination(card.id)}
                    >
                      <span className="postcard-thumb">
                        <Image src={imgPath(card.image)} alt="" fill sizes="120px" />
                      </span>
                      <span className="postcard-label">
                        {card.label[locale]}
                        <i aria-hidden="true">{selected ? "✓" : "+"}</i>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="studio-avatar-wrap" aria-hidden="true">
                <div className="studio-avatar-glow" />
                <Image
                  src="/images/travel-concierge.png"
                  alt=""
                  width={360}
                  height={360}
                  sizes="(max-width: 900px) 220px, 290px"
                />
              </div>
            </div>

            <p className="studio-stage-note">
              {t(
                "01 Share plans → 02 Receive personal itinerary & quote → 03 Enjoy & pay on the last day.",
                "01 Chia sẻ kế hoạch → 02 Nhận lịch trình & báo giá riêng → 03 Tận hưởng, thanh toán ngày cuối.",
                "01 일정 공유 → 02 맞춤 일정·견적 수신 → 03 여행 후 마지막 날 결제.",
              )}
            </p>
          </div>
        </div>

        {/* Right column: Interactive Stepped Profile & Booking Form Card */}
        <form className="studio-card" id="booking-form" onSubmit={handleSubmit} noValidate>
          <div className="studio-progress-top">
            <div>
              <span className="studio-progress-label">{t("BOOKING BRIEF PROGRESS", "TIẾN ĐỘ HỒ SƠ ĐẶT DỊCH VỤ", "예약 요청 진행률")}</span>
              <div className="studio-progress-value">
                <strong>{completion}%</strong>
                <span>{t("COMPLETE", "HOÀN TẤT", "완료")}</span>
              </div>
            </div>
            <span className="studio-progress-icon" aria-hidden="true">
              <Icon name="sun" />
            </span>
          </div>

          <div className="studio-bar" role="progressbar" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${completion}%` }} />
          </div>

          <div className="studio-tabs" role="tablist" aria-label={t("Booking steps", "Các bước đặt dịch vụ", "예약 단계")}>
            {stepTabs.map(([num, label], idx) => {
              const done =
                (idx === 0 && (draft.destinations.length > 0 || Boolean(effectiveServiceId))) ||
                (idx === 1 && dateValid && guestsValid && seatsValid) ||
                (idx === 2 && Boolean(draft.style || draft.language)) ||
                (idx === 3 && state.status === "success");
              return (
                <button
                  key={num}
                  type="button"
                  role="tab"
                  aria-selected={step === idx}
                  className={`studio-tab${step === idx ? " active" : ""}${done ? " done" : ""}`}
                  onClick={() => handleJump(idx)}
                >
                  <span>{done && step !== idx ? "✓" : num}</span>
                  <b>{label}</b>
                </button>
              );
            })}
          </div>

          <div className="studio-step-body">
            {plannerApplied ? (
              <p className="studio-applied-ok" role="status" style={{ marginBottom: 14 }}>
                ✓{" "}
                {t(
                  "Your trip brief is filled in. Add your pickup location and contact details to request a quote.",
                  "Đã điền mong muốn chuyến đi. Anh/chị bổ sung điểm đón và thông tin liên hệ để nhận tư vấn, báo giá nhé.",
                  "여행 초안이 입력되었습니다. 픽업 장소와 연락처를 입력해 견적을 요청하세요.",
                )}
              </p>
            ) : null}

            <div className="studio-step-heading">
              <span className="step-num">{stepTabs[step][0]}</span>
              <div>
                <small>{t(`STEP ${step + 1} OF 4`, `BƯỚC ${step + 1}/4`, `4단계 중 ${step + 1}단계`)}</small>
                <h3>
                  {step === 0
                    ? t("Choose destinations or service", "Chọn điểm đến hoặc dịch vụ", "여행지 또는 서비스 선택")
                    : step === 1
                      ? t("Travel date, time & vehicle", "Ngày đi, giờ đón & loại xe", "날짜, 시간 및 차량 선택")
                      : step === 2
                        ? t("Your travel style & guide language", "Gu trải nghiệm & ngôn ngữ HDV", "여행 스타일 및 가이드 언어")
                        : t("Pickup & contact details", "Điểm đón & thông tin liên hệ", "픽업 장소 및 연락처")}
                </h3>
              </div>
            </div>

            {step === 0 ? (
              <div className="studio-panel-step">
                <div className="studio-dest-grid" role="group" aria-label={t("Destinations", "Điểm đến", "여행지")}>
                  {DESTINATIONS.map((id) => {
                    const active = draft.destinations.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`studio-choice${active ? " active" : ""}`}
                        aria-pressed={active}
                        onClick={() => toggleDestination(id)}
                      >
                        <span>{destinationNames[locale][id]}</span>
                        <i aria-hidden="true">{active ? "✓" : "+"}</i>
                      </button>
                    );
                  })}
                </div>

                <label className="studio-field">
                  <span>{t("Service package", "Gói dịch vụ (tour / thuê xe / sân bay)", "서비스 선택")}</span>
                  <select
                    name="serviceId"
                    value={effectiveServiceId}
                    onChange={(event) => {
                      setError("");
                      setServiceId(event.target.value);
                    }}
                  >
                    <option value="">{t("Auto-match or choose service", "Tự chọn theo điểm đến hoặc chọn dịch vụ", "자동 매칭 또는 서비스 선택")}</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="studio-field" htmlFor="studio-wishes">
                  <span>{t("Any special wishes? (optional)", "Mong muốn riêng (không bắt buộc)", "특별히 원하시는 점 (선택)")}</span>
                  <textarea
                    id="studio-wishes"
                    name="wishes"
                    rows={2}
                    maxLength={800}
                    value={draft.prompt}
                    onChange={(event) => setDraft({ ...draft, prompt: event.target.value })}
                    placeholder={t(
                      "E.g. Traveling with kids, sunset at Hoi An, local seafood, flexible start time...",
                      "VD: Đi cùng trẻ nhỏ, ngắm hoàng hôn Hội An, thích quán ăn địa phương, khởi hành muộn...",
                      "예: 아이와 함께, 호이안 야경, 현지 맛집, 여유로운 출발 시간...",
                    )}
                  />
                </label>
              </div>
            ) : step === 1 ? (
              <div className="studio-panel-step">
                <div className="studio-two-col">
                  <label className="studio-field">
                    <span>{t("Travel date *", "Ngày đi dự kiến *", "희망 출발일 *")}</span>
                    <input
                      name="date"
                      type="date"
                      min={minDate}
                      value={draft.date}
                      onChange={(event) => {
                        setError("");
                        setDraft({ ...draft, date: event.target.value });
                      }}
                    />
                  </label>

                  <label className="studio-field">
                    <span>{t("Pickup time (optional)", "Giờ đón (không bắt buộc)", "픽업 시간 (선택)")}</span>
                    <input
                      name="time"
                      type="time"
                      value={time}
                      onChange={(event) => setTime(event.target.value)}
                    />
                  </label>
                </div>

                <div className="studio-two-col">
                  <div className="studio-field">
                    <span>{t("Guests (1–15) *", "Số khách (1–15 người) *", "인원 (1~15명) *")}</span>
                    <div className="guest-stepper">
                      <button
                        type="button"
                        aria-label={t("Decrease guests", "Giảm số khách", "인원 줄이기")}
                        onClick={() => updateGuests(Math.max(1, (Number.isInteger(draft.guests) ? draft.guests : 2) - 1))}
                      >
                        −
                      </button>
                      <input
                        name="guests"
                        type="number"
                        min={1}
                        max={15}
                        aria-label={t("Number of guests", "Số khách", "인원")}
                        value={draft.guests || ""}
                        onChange={(event) => updateGuests(Number(event.target.value))}
                      />
                      <button
                        type="button"
                        aria-label={t("Increase guests", "Tăng số khách", "인원 늘리기")}
                        onClick={() => updateGuests(Math.min(15, (Number.isInteger(draft.guests) ? draft.guests : 1) + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <label className="studio-field">
                    <span>{t("Private vehicle", "Loại xe riêng", "전용 차량")}</span>
                    <select
                      name="vehicle"
                      value={vehicle}
                      onChange={(event) => {
                        setError("");
                        setVehicle(event.target.value as "4" | "7" | "16");
                      }}
                    >
                      {([4, 7, 16] as const).map((n) => (
                        <option key={n} value={String(n)}>
                          {n} {t("seats", "chỗ", "인승")}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {recommendedVehicle ? (
                  <div className="studio-vehicle-hint" role="status">
                    <Icon name="shield" />
                    <span>
                      {t("Recommended:", "Gợi ý phù hợp:", "추천 차량:")}{" "}
                      <strong>{vehicleLabel}</strong>{" "}
                      <small>{t("(includes driver seat)", "(đã trừ ghế tài xế)", "(기사님 좌석 포함)")}</small>
                    </span>
                  </div>
                ) : null}
              </div>
            ) : step === 2 ? (
              <div className="studio-panel-step">
                <div className="studio-style-grid" role="group" aria-label={t("Travel style", "Phong cách du lịch", "여행 스타일")}>
                  {styles.map((option) => {
                    const active = draft.style === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        className={`studio-choice${active ? " active" : ""}`}
                        aria-pressed={active}
                        onClick={() => setDraft({ ...draft, style: active ? "" : option })}
                      >
                        <span>{option}</span>
                        <i aria-hidden="true">{active ? "✓" : "+"}</i>
                      </button>
                    );
                  })}
                </div>

                <div className="studio-field">
                  <span>{t("Preferred guide language", "Ngôn ngữ HDV mong muốn", "희망 가이드 언어")}</span>
                  <div className="studio-lang-chips">
                    {langOptions.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        className={draft.language === lang ? "active" : undefined}
                        aria-pressed={draft.language === lang}
                        onClick={() => setDraft({ ...draft, language: draft.language === lang ? "" : lang })}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                  <input
                    value={draft.language}
                    maxLength={120}
                    onChange={(event) => setDraft({ ...draft, language: event.target.value })}
                    placeholder={t("Or type another language...", "Hoặc nhập ngôn ngữ khác...", "다른 언어를 입력해 주세요...")}
                  />
                  <small>
                    {t(
                      "Guide availability in your preferred language will be confirmed by our team.",
                      "Đội ngũ sẽ xác nhận khả năng bố trí HDV đúng ngôn ngữ mong muốn.",
                      "희망 언어 가이드 배정 가능 여부는 담당자가 확인해 드립니다.",
                    )}
                  </small>
                </div>
              </div>
            ) : (
              <div className="studio-panel-step">
                <div className="studio-two-col">
                  <label className="studio-field">
                    <span>{t("Full name *", "Họ tên *", "성함 *")}</span>
                    <input
                      ref={nameInputRef}
                      name="name"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(event) => {
                        setError("");
                        setName(event.target.value);
                      }}
                      placeholder={t("Your name", "VD: Nguyễn Minh Anh", "홍길동")}
                    />
                  </label>

                  <label className="studio-field">
                    <span>Email / WhatsApp *</span>
                    <input
                      name="contact"
                      required
                      autoComplete="email"
                      value={contact}
                      onChange={(event) => {
                        setError("");
                        setContact(event.target.value);
                      }}
                      placeholder={t("Email or WhatsApp / Zalo", "Số Zalo / WhatsApp hoặc email", "이메일 또는 WhatsApp")}
                    />
                  </label>
                </div>

                <div className="studio-two-col">
                  <label className="studio-field">
                    <span>{t("Pickup location *", "Điểm đón *", "픽업 장소 *")}</span>
                    <input
                      name="pickup"
                      required
                      value={pickup}
                      onChange={(event) => {
                        setError("");
                        setPickup(event.target.value);
                      }}
                      placeholder={t("Airport / Hotel", "Sân bay / Khách sạn", "공항 / 호텔")}
                    />
                  </label>

                  <label className="studio-field">
                    <span>{t("Nationality (optional)", "Quốc tịch (tùy chọn)", "국적 (선택)")}</span>
                    <input
                      name="nationality"
                      autoComplete="country-name"
                      value={nationality}
                      onChange={(event) => setNationality(event.target.value)}
                      placeholder={t("E.g. Vietnam, Australia...", "VD: Việt Nam...", "예: 대한민국")}
                    />
                  </label>
                </div>

                <label className="studio-field">
                  <span>{t("Additional notes (optional)", "Ghi chú thêm cho tài xế / HDV", "추가 요청 사항")}</span>
                  <textarea
                    name="notes"
                    rows={2}
                    maxLength={1200}
                    value={guestNotes}
                    onChange={(event) => setGuestNotes(event.target.value)}
                    placeholder={t("Flight number, child seat, hotel drop-off...", "Số chuyến bay, ghế trẻ em, yêu cầu riêng...", "항공편 번호, 유아용 카시트 등...")}
                  />
                </label>

                <small className="studio-brief-disclaimer">
                  {t(
                    "Free consultation request — final itinerary, availability and price will be confirmed before you go. No deposit required.",
                    "Yêu cầu tư vấn & đặt dịch vụ miễn phí — lịch trình, tình trạng dịch vụ và giá sẽ được đội ngũ xác nhận trước khi đi. Không đặt cọc.",
                    "무료 상담 요청입니다. 최종 일정, 가능 여부 및 가격은 출발 전 담당자가 확정해 드리며 선금이 없습니다.",
                  )}
                </small>
              </div>
            )}

            <div className="honeypot" aria-hidden="true">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </label>
            </div>

            {error ? (
              <p className="concierge-error" role="alert">
                {error}
              </p>
            ) : null}

            <p
              id="booking-result"
              className={state.status === "success" ? "studio-applied-ok" : state.status === "error" ? "concierge-error" : "sr-label"}
              role="status"
            >
              {state.status === "success" &&
                `${t("✦ Request received. Your reference: ", "✦ Đã nhận yêu cầu. Mã booking: ", "✦ 요청이 접수되었습니다. 예약 번호: ")}${state.reference}`}
              {state.status === "error" && serverErrors[state.error]}
            </p>

            <div className="studio-actions">
              {step > 0 ? (
                <button
                  type="button"
                  className="studio-back"
                  onClick={() => {
                    setError("");
                    setStep((s) => Math.max(0, s - 1));
                  }}
                >
                  ‹ {t("Back", "Quay lại", "이전")}
                </button>
              ) : (
                <span className="studio-hint-small">{t("Takes ~30 seconds", "Chỉ mất ~30 giây", "약 30초 소요")}</span>
              )}

              {step < 3 ? (
                <button type="button" className="button studio-next" onClick={handleNext}>
                  {t("Continue", "Tiếp tục", "다음")} <Icon name="arrow" />
                </button>
              ) : (
                <button type="submit" className="button studio-next" disabled={pending}>
                  {pending
                    ? t("Sending…", "Đang gửi…", "전송 중…")
                    : t("Request private booking", "Gửi yêu cầu đặt dịch vụ", "예약 요청하기")}{" "}
                  <Icon name="arrow" />
                </button>
              )}
            </div>
          </div>

          {/* Live Trip Dossier Footer */}
          <div className="studio-dossier">
            <div className="studio-dossier-head">
              <strong>{t("LIVE BOOKING BRIEF", "HỒ SƠ CHUYẾN ĐI", "실시간 여행 초안")}</strong>
              <span>
                <Icon name="shield" /> {t("No deposit", "Không cọc", "선금 없음")}
              </span>
            </div>
            <dl className="studio-dossier-grid">
              <div>
                <dt>{t("PLACES / SERVICE", "ĐIỂM ĐẾN / DỊCH VỤ", "여행지 · 서비스")}</dt>
                <dd className={effectiveDestination || selectedServiceLabel ? "filled" : undefined}>
                  {effectiveDestination || selectedServiceLabel || unsetText}
                </dd>
              </div>
              <div>
                <dt>{t("DATE", "NGÀY ĐI", "날짜")}</dt>
                <dd className={dateValid ? "filled" : undefined}>
                  {dateValid ? (time ? `${draft.date} · ${time}` : draft.date) : unsetText}
                </dd>
              </div>
              <div>
                <dt>{t("GUESTS & CAR", "KHÁCH & XE", "인원·차량")}</dt>
                <dd className={guestsValid ? "filled" : undefined}>
                  {guestsValid ? `${draft.guests} ${t("guests", "khách", "명")} · ${vehicleLabel}` : unsetText}
                </dd>
              </div>
              <div>
                <dt>{t("STYLE", "PHONG CÁCH", "스타일")}</dt>
                <dd className={draft.style ? "filled" : undefined}>
                  {draft.style || t("Team suggestion", "Đội ngũ gợi ý", "담당자 추천")}
                </dd>
              </div>
              <div className="wide">
                <dt>{t("GUIDE LANGUAGE", "NGÔN NGỮ HDV", "가이드 언어")}</dt>
                <dd className={draft.language ? "filled" : undefined}>
                  {draft.language || t("Confirm later", "Xác nhận sau", "상담 후 확정")}
                </dd>
              </div>
            </dl>
            <div className="studio-direct-channels">
              <span>{t("Prefer instant chat?", "Muốn nhắn trực tiếp?", "바로 상담하기:")}</span>
              <a
                href={composedNotes ? `${whatsapp}?text=${encodeURIComponent(composedNotes)}` : whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp ↗
              </a>
              <a href={zalo} target="_blank" rel="noopener noreferrer">
                Zalo ↗
              </a>
              <a href={phone}>{t("Call", "Gọi", "전화")}</a>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
