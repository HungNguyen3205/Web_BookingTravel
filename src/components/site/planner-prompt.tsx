"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import {
  destinationNames,
  FOCUS_STUDIO_EVENT,
  OPEN_PLANNER_EVENT,
  parseTripPrompt,
  vehicleForGuests,
} from "@/lib/trip-planner";
import { Icon } from "./icons";

const PLACEHOLDERS: Record<Locale, readonly string[]> = {
  vi: [
    "Bạn muốn đi đâu? VD: Gia đình 4 người đi Hội An & Bà Nà...",
    "Thử gõ: Cặp đôi đi Huế qua đèo Hải Vân, thích chụp ảnh...",
    "Thử gõ: Nhóm 6 khách đi Đà Nẵng – Hội An, cần HDV tiếng Anh...",
  ],
  en: [
    "Tell us your trip: Family of 4 for Hoi An & Ba Na Hills...",
    "Try: Couple visiting Hue via Hai Van Pass, photography...",
    "Try: 6 guests exploring Da Nang & Hoi An, English guide...",
  ],
  ko: [
    "여행 계획을 알려주세요: 가족 4명 호이안 & 바나힐 투어...",
    "예시: 커플 하이번 고개 & 후에 인생샷 투어...",
    "예시: 6명 다낭 · 호이안 한국어 가이드 단독 차량...",
  ],
};

const QUICK_CHIPS: Record<Locale, readonly { label: string; prompt: string }[]> = {
  vi: [
    { label: "Cầu Vàng & Hội An", prompt: "Đi Bà Nà Hills Cầu Vàng và phố cổ Hội An" },
    { label: "Đèo Hải Vân & Huế", prompt: "Tham quan cố đô Huế qua đèo Hải Vân, thích chụp ảnh" },
    { label: "Gia đình 4–6 khách", prompt: "Gia đình 4 người đi Đà Nẵng và Hội An, lịch trình thư thái" },
    { label: "Hành trình 5 ngày", prompt: "Tour riêng 5 ngày khám phá Đà Nẵng, Hội An, Bà Nà và Huế" },
  ],
  en: [
    { label: "Golden Bridge & Hoi An", prompt: "Ba Na Hills Golden Bridge and Hoi An Ancient Town" },
    { label: "Hai Van Pass & Hue", prompt: "Hue Imperial City via Hai Van Pass, nature & photography" },
    { label: "Family of 4–6", prompt: "Family of 4 visiting Da Nang and Hoi An, relaxed pace" },
    { label: "5-day private journey", prompt: "5-day private tour across Da Nang, Hoi An, Ba Na and Hue" },
  ],
  ko: [
    { label: "골든브릿지 & 호이안", prompt: "바나힐 골든브릿지와 호이안 야경 단독 투어" },
    { label: "하이번 고개 & 후에", prompt: "하이번 고개와 후에 황궁 인생샷 투어" },
    { label: "가족 4~6인", prompt: "부모님과 가족 4명 다낭 호이안 여유로운 일정" },
    { label: "5일 단독 투어", prompt: "다낭, 호이안, 바나힐, 후에 5일 맞춤 투어" },
  ],
};

export function PlannerPrompt({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const [prompt, setPrompt] = useState("");
  const [hintIndex, setHintIndex] = useState(0);
  const [focused, setFocused] = useState(false);

  const hints = PLACEHOLDERS[locale];
  const chips = QUICK_CHIPS[locale];

  useEffect(() => {
    if (focused || prompt.trim()) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setHintIndex((i) => (i + 1) % hints.length), 4200);
    return () => window.clearInterval(timer);
  }, [focused, prompt, hints.length]);

  const parsed = useMemo(() => parseTripPrompt(prompt, locale), [prompt, locale]);
  const hasDetected = Boolean(parsed.destinations.length || parsed.guests || parsed.style || parsed.language);

  function launchWithPrompt(text: string) {
    const clean = text.trim();
    const studio = document.querySelector("[data-trip-studio]");
    if (studio) {
      window.dispatchEvent(new CustomEvent(FOCUS_STUDIO_EVENT, { detail: { prompt: clean } }));
      studio.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
      });
      return;
    }
    window.dispatchEvent(new CustomEvent(OPEN_PLANNER_EVENT, { detail: { prompt: clean } }));
  }

  return (
    <div className="planner-prompt-wrap">
      <form
        className={`planner-prompt${focused ? " is-focused" : ""}`}
        action={`/${locale}#booking`}
        onSubmit={(event) => {
          event.preventDefault();
          launchWithPrompt(prompt);
        }}
      >
        <div className="prompt-avatar" aria-hidden="true">
          <Image src="/images/travel-concierge.png" alt="" width={72} height={72} sizes="56px" />
        </div>
        <label htmlFor="trip-wish">
          <span>{t("YOUR TRIP, YOUR WAY", "THIẾT KẾ CHUYẾN ĐI CỦA BẠN", "나만의 여행을 디자인하세요")}</span>
          <input
            id="trip-wish"
            name="wish"
            value={prompt}
            maxLength={800}
            autoComplete="off"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={hints[hintIndex]}
          />
        </label>
        {prompt ? (
          <button
            type="button"
            className="prompt-clear"
            aria-label={t("Clear", "Xóa", "지우기")}
            onClick={() => setPrompt("")}
          >
            ×
          </button>
        ) : null}
        <button
          type="submit"
          className="prompt-submit"
          aria-label={t("Start planning my trip", "Bắt đầu thiết kế chuyến đi", "여행 계획 시작하기")}
        >
          <Icon name="arrow" />
        </button>
      </form>

      {hasDetected ? (
        <div className="prompt-detected" role="status" aria-live="polite">
          <span className="detected-label">{t("Smart match:", "Đã nhận diện:", "자동 인식:")}</span>
          {parsed.destinations.length > 0 ? (
            <span className="detected-tag">
              {parsed.destinations.map((id) => destinationNames[locale][id]).join(" · ")}
            </span>
          ) : null}
          {parsed.guests ? (
            <span className="detected-tag">
              {parsed.guests} {t("guests", "khách", "명")} · {vehicleForGuests(parsed.guests)} {t("seats", "chỗ", "인승")}
            </span>
          ) : null}
          {parsed.style ? <span className="detected-tag">{parsed.style}</span> : null}
          {parsed.language ? <span className="detected-tag">{parsed.language}</span> : null}
        </div>
      ) : (
        <div className="prompt-chips" role="group" aria-label={t("Quick trip ideas", "Gợi ý nhanh", "빠른 여행 추천")}>
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              className="prompt-chip"
              onClick={() => {
                setPrompt(chip.prompt);
                launchWithPrompt(chip.prompt);
              }}
            >
              <span aria-hidden="true">✦</span> {chip.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
