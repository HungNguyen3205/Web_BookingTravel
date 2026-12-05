"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import {
  createBookingPrefill, destinationNames, DESTINATIONS, isTravelDate, OPEN_PLANNER_EVENT,
  parseTripPrompt, PREFILL_BOOKING_EVENT, travelStyleOptions, type Destination, type TripDraft,
} from "@/lib/trip-planner";
import { Icon } from "./icons";

type Props = { locale: Locale; minDate: string; serviceIds: string[]; whatsapp: string; zalo: string; phone: string };

/** A guided planner, not an AI or a live-agent simulation. Personal details stay in the booking form. */
export function TravelConcierge({ locale, minDate, serviceIds, whatsapp, zalo, phone }: Props) {
  const t = translator(locale);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [greeting, setGreeting] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<TripDraft>({ destinations: [], date: "", guests: 2, style: "", language: "", prompt: "" });
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const storageKey = `dndg:greeting:v1:${locale}`;

  const dismissGreeting = useCallback(() => {
    setGreeting(false);
    try { sessionStorage.setItem(storageKey, "dismissed"); } catch { /* Storage may be disabled. */ }
  }, [storageKey]);

  const openPlanner = useCallback((prompt?: string) => {
    dismissGreeting();
    setMinimized(false);
    if (prompt?.trim()) {
      const clean = prompt.trim().slice(0, 800);
      const parsed = parseTripPrompt(clean, locale);
      setDraft((previous) => ({
        ...previous,
        prompt: clean,
        destinations: parsed.destinations.length ? parsed.destinations : previous.destinations,
        guests: parsed.guests ?? previous.guests,
        style: parsed.style ?? previous.style,
        language: parsed.language ?? previous.language,
      }));
      setStep(parsed.destinations.length ? 1 : 0);
    }
    setError("");
    setOpen(true);
  }, [dismissGreeting, locale, setMinimized, setDraft, setStep, setError, setOpen]);

  const closePlanner = useCallback(() => {
    setOpen(false);
    launcher.current?.focus();
  }, []);

  useEffect(() => {
    const greet = window.setTimeout(() => {
      try { if (sessionStorage.getItem(storageKey)) return; } catch { /* Continue without persistence. */ }
      setGreeting(true);
    }, 1800);
    const hide = window.setTimeout(() => setGreeting(false), 12000);
    const onOpen = (event: Event) => openPlanner((event as CustomEvent<{ prompt?: string }>).detail?.prompt);
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-planner]")) return;
      event.preventDefault();
      openPlanner();
    };
    window.addEventListener(OPEN_PLANNER_EVENT, onOpen);
    document.addEventListener("click", onClick);
    return () => {
      window.clearTimeout(greet);
      window.clearTimeout(hide);
      window.removeEventListener(OPEN_PLANNER_EVENT, onOpen);
      document.removeEventListener("click", onClick);
    };
  }, [openPlanner, storageKey]);

  useEffect(() => {
    if (!open) return;
    heading.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closePlanner(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closePlanner]);

  const prefill = createBookingPrefill(draft, serviceIds, locale, minDate);
  const toggleDestination = (destination: Destination) => setDraft((previous) => ({
    ...previous,
    destinations: previous.destinations.includes(destination)
      ? previous.destinations.filter((value) => value !== destination)
      : [...previous.destinations, destination],
  }));

  function next() {
    if (step === 0 && !draft.destinations.length) {
      setError(t("Choose at least one place to visit.", "Anh/chị chọn ít nhất một điểm muốn ghé nhé.", "여행지를 하나 이상 선택해 주세요."));
      return;
    }
    if (step === 1 && (!isTravelDate(draft.date, minDate) || !Number.isInteger(draft.guests) || draft.guests < 1 || draft.guests > 15)) {
      setError(t("Choose a valid date and 1–15 guests.", "Vui lòng chọn ngày từ hôm nay và số khách từ 1–15.", "오늘 이후 날짜와 1~15명의 인원을 선택해 주세요."));
      return;
    }
    setError("");
    setStep((value) => Math.min(value + 1, 2));
  }

  function finish() {
    if (!prefill) return;
    window.dispatchEvent(new CustomEvent(PREFILL_BOOKING_EVENT, { detail: prefill }));
    setOpen(false);
    const form = document.getElementById("booking-form");
    form?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
    form?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
  }

  return (
    <div className={`travel-concierge${minimized ? " is-minimized" : ""}`}>
      {greeting && !open && !minimized ? (
        <div className="concierge-greeting">
          <button type="button" className="greeting-dismiss" onClick={dismissGreeting} aria-label={t("Dismiss greeting", "Ẩn lời chào", "인사 닫기")}>×</button>
          <button type="button" className="greeting-message" onClick={() => openPlanner()}>
            <b>{t("Hello, welcome!", "Xin chào anh/chị!", "안녕하세요!")} <span aria-hidden="true">👋</span></b>
            <span>{t("Shall we plan your private tour?", "Mình cùng thiết kế chuyến đi nhé?", "맞춤 여행을 함께 계획할까요?")}</span>
          </button>
        </div>
      ) : null}

      {open ? (
        <section id={`${titleId}-panel`} className="concierge-panel" role="dialog" aria-modal="false" aria-labelledby={titleId}>
          <div className="concierge-header">
            <div className="concierge-header-avatar" aria-hidden="true"><Image src="/images/travel-concierge.png" alt="" width={64} height={64} sizes="52px" /></div>
            <div><small>DA NANG DRIVER-GUIDE</small><h2 id={titleId} ref={heading} tabIndex={-1}>{t("Your travel concierge", "Trợ lý hành trình", "여행 플래너")}</h2></div>
            <button type="button" className="concierge-close" onClick={closePlanner} aria-label={t("Close trip planner", "Đóng thiết kế hành trình", "여행 플래너 닫기")}>×</button>
          </div>
          <div className="concierge-progress" aria-label={t(`Step ${step + 1} of 3`, `Bước ${step + 1} trên 3`, `3단계 중 ${step + 1}단계`)}>
            {[t("Places", "Điểm đến", "여행지"), t("Your wishes", "Mong muốn", "여행 취향"), t("Your brief", "Hành trình", "여행 초안")].map((label, index) => (
              <span key={label} className={index <= step ? "active" : undefined}><i>{index + 1}</i>{label}</span>
            ))}
          </div>
          <div className="concierge-body">
            <p className="concierge-bubble" role="status">{step === 0
              ? t("A wonderful journey starts with a place. Where would you like to explore?", "Một chuyến đi đẹp bắt đầu từ điểm đến. Anh/chị muốn khám phá những đâu?", "멋진 여행의 시작, 어디를 둘러보고 싶으세요?")
              : step === 1
                ? t("A few details will help our team tailor the journey to your pace.", "Thêm một chút thông tin để đội ngũ tư vấn lịch trình đúng nhịp của anh/chị nhé.", "취향에 맞는 여행을 위해 몇 가지만 더 알려주세요.")
                : t("Here is your trip brief. Complete your contact details in the booking form and our team will advise on the itinerary and price.", "Đây là bản phác thảo mong muốn của anh/chị. Điền thêm thông tin liên hệ ở form để đội ngũ tư vấn lịch trình và báo giá.", "여행 초안입니다. 문의 양식에 연락처를 입력하면 담당자가 일정과 견적을 안내해 드립니다.")}</p>

            {step === 0 ? (
              <div className="concierge-step">
                <div className="destination-options" role="group" aria-label={t("Places to visit", "Điểm muốn ghé", "희망 여행지")}>
                  {DESTINATIONS.map((destination) => <button type="button" key={destination} aria-pressed={draft.destinations.includes(destination)} onClick={() => toggleDestination(destination)}>{destinationNames[locale][destination]}<span aria-hidden="true">{draft.destinations.includes(destination) ? "✓" : "+"}</span></button>)}
                </div>
                <label>{t("Tell us a little more", "Kể thêm về chuyến đi", "여행에 대해 더 알려주세요")}
                  <textarea value={draft.prompt} maxLength={800} rows={3} onChange={(event) => setDraft({ ...draft, prompt: event.target.value })} placeholder={t("A family trip, a relaxing escape, places you love…", "Đi cùng gia đình, muốn nghỉ dưỡng, những điểm yêu thích…", "가족 여행, 여유로운 휴식, 좋아하는 장소…")} />
                </label>
              </div>
            ) : step === 1 ? (
              <div className="concierge-step concierge-fields">
                <label>{t("Travel date", "Ngày dự kiến", "여행 날짜")}<input type="date" min={minDate} value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} /></label>
                <label>{t("Guests", "Số khách", "인원")}<input type="number" min={1} max={15} value={draft.guests || ""} onChange={(event) => setDraft({ ...draft, guests: Number(event.target.value) })} /></label>
                <label className="wide">{t("Travel style", "Phong cách yêu thích", "여행 스타일")}
                  <select value={draft.style} onChange={(event) => setDraft({ ...draft, style: event.target.value })}>
                    <option value="">{t("Let our team suggest", "Để đội ngũ gợi ý", "담당자 추천 받기")}</option>
                    {travelStyleOptions[locale].map((style) => <option key={style}>{style}</option>)}
                  </select>
                </label>
                <label className="wide">{t("Preferred guide language", "Ngôn ngữ HDV mong muốn", "희망 가이드 언어")}
                  <input value={draft.language} maxLength={120} onChange={(event) => setDraft({ ...draft, language: event.target.value })} placeholder={t("English, Vietnamese, another language…", "Tiếng Việt, Anh, Hàn hoặc ngôn ngữ khác…", "한국어, 영어, 베트남어 등…")} />
                  <small>{t("Guide availability will be confirmed by our team.", "Đội ngũ sẽ xác nhận khả năng bố trí HDV phù hợp.", "가이드 배정 가능 여부는 담당자가 확인합니다.")}</small>
                </label>
              </div>
            ) : (
              <div className="concierge-summary">
                <div className="summary-title"><Icon name="sun" /><strong>{t("Your private journey", "Chuyến đi dành riêng cho bạn", "나만의 프라이빗 여행")}</strong></div>
                <p className="summary-destinations">{draft.destinations.map((destination) => destinationNames[locale][destination]).join(" → ")}</p>
                <dl>
                  <div><dt>{t("Date", "Ngày đi", "날짜")}</dt><dd>{draft.date}</dd></div>
                  <div><dt>{t("Guests", "Số khách", "인원")}</dt><dd>{draft.guests}</dd></div>
                  {draft.style ? <div><dt>{t("Style", "Phong cách", "스타일")}</dt><dd>{draft.style}</dd></div> : null}
                  {draft.language ? <div><dt>{t("Guide language", "Ngôn ngữ HDV", "가이드 언어")}</dt><dd>{draft.language}</dd></div> : null}
                </dl>
                {draft.prompt ? <p className="summary-wishes">{draft.prompt}</p> : null}
                <small>{t("A planning request, subject to itinerary, availability and price confirmation.", "Bản phác thảo để tư vấn; lịch trình, dịch vụ và giá sẽ được xác nhận sau.", "일정, 서비스 및 가격은 상담 후 확정됩니다.")}</small>
              </div>
            )}
            {error ? <p className="concierge-error" role="alert">{error}</p> : null}
            {step === 2 && !prefill ? <p className="concierge-error" role="status">{t("Please contact our team to arrange this journey.", "Vui lòng liên hệ đội ngũ để sắp xếp chuyến đi này.", "여행 예약은 담당자에게 문의해 주세요.")}</p> : null}
          </div>
          <div className="concierge-panel-actions">
            {step > 0 ? <button type="button" className="concierge-back" onClick={() => { setStep(step - 1); setError(""); }}>{t("Back", "Quay lại", "이전")}</button> : <span className="concierge-private">{t("Made around you", "Theo mong muốn của bạn", "취향에 맞춘 여행")}</span>}
            {step < 2 ? <button type="button" className="button" onClick={next}>{t("Continue", "Tiếp tục", "다음")} <Icon name="arrow" /></button>
              : <button type="button" className="button" disabled={!prefill} onClick={finish}>{t("Complete request", "Hoàn thiện yêu cầu", "문의 작성하기")} <Icon name="arrow" /></button>}
          </div>
          <div className="concierge-contact">
            <span>{t("Speak with our team", "Trao đổi với đội ngũ", "담당자 문의")}</span>
            <a href={prefill ? `${whatsapp}?text=${encodeURIComponent(prefill.notes)}` : whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
            <a href={zalo} target="_blank" rel="noopener noreferrer">Zalo ↗</a>
            <a href={phone}>{t("Call", "Gọi", "전화")}</a>
          </div>
        </section>
      ) : null}

      <div className="concierge-launcher-row">
        {!minimized && !open ? <button type="button" className="concierge-caption" onClick={() => openPlanner()}>{t("Plan your journey", "Thiết kế hành trình", "여행 계획하기")}<small>{t("Private & tailor-made", "Riêng tư & theo yêu cầu", "프라이빗 & 맞춤 여행")}</small></button> : null}
        <button ref={launcher} type="button" className="concierge-launcher" aria-label={t("Open your travel concierge", "Mở trợ lý thiết kế hành trình", "여행 플래너 열기")} aria-expanded={open} aria-controls={open ? `${titleId}-panel` : undefined} onClick={() => open ? closePlanner() : openPlanner()}>
          <span className="concierge-coin" aria-hidden="true">
            <span className="coin-face coin-logo"><Image src="/images/logo.webp" alt="" width={96} height={96} sizes="88px" /></span>
            <span className="coin-face coin-guide"><Image src="/images/travel-concierge.png" alt="" width={120} height={120} sizes="110px" /></span>
          </span>
          <span className="concierge-chat-mark" aria-hidden="true"><Icon name="chat" /></span>
        </button>
        {!open && !minimized ? <button type="button" className="concierge-minimize" aria-label={t("Minimize concierge", "Thu gọn trợ lý", "플래너 최소화")}
          onClick={() => { setMinimized(true); dismissGreeting(); }}>−</button> : null}
      </div>
    </div>
  );
}
