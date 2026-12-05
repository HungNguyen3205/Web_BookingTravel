"use client";

import Image from "next/image";
import { useState } from "react";
import { translator, type Locale } from "@/lib/i18n";
import { OPEN_PLANNER_EVENT } from "@/lib/trip-planner";
import { Icon } from "./icons";

export function PlannerPrompt({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const [prompt, setPrompt] = useState("");
  return (
    <form className="planner-prompt" action={`/${locale}#booking`} onSubmit={(event) => {
      event.preventDefault();
      window.dispatchEvent(new CustomEvent(OPEN_PLANNER_EVENT, { detail: { prompt } }));
    }}>
      <div className="prompt-avatar" aria-hidden="true">
        <Image src="/images/travel-concierge.png" alt="" width={72} height={72} sizes="64px" />
      </div>
      <label htmlFor="trip-wish">
        <span>{t("YOUR TRIP, YOUR WAY", "THIẾT KẾ CHUYẾN ĐI CỦA BẠN", "나만의 여행을 디자인하세요")}</span>
        <input id="trip-wish" name="wish" value={prompt} maxLength={800} onChange={(event) => setPrompt(event.target.value)}
          placeholder={t("Where would you love to go?", "Anh/chị muốn khám phá đâu ở miền Trung?", "어디로 떠나고 싶으세요?")} />
      </label>
      <button type="submit" aria-label={t("Start planning my trip", "Bắt đầu thiết kế chuyến đi", "여행 계획 시작하기")}>
        <Icon name="arrow" />
      </button>
    </form>
  );
}
