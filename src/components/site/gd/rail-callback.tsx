"use client";

import { useActionState, useState, type FormEvent } from "react";
import { submitCallback, type CallbackState } from "@/app/[lang]/actions";
import { translator, type Locale } from "@/lib/i18n";
import type { TourFormat } from "@/lib/tour-formats";
import { Icon, WhatsAppIcon } from "../icons";

const initial: CallbackState = { status: "idle" };
const phoneOk = (value: string) => {
  const digits = value.replace(/\D/g, "");
  return /^\+?[\d\s().-]+$/.test(value.trim()) && digits.length >= 8 && digits.length <= 15;
};

/**
 * Tour page rail: one phone field + "Send" (staff call back about this tour), then Zalo / WhatsApp below.
 * Saved like the floating quick-consult (source "callback") and posted to the staff Telegram group.
 */
export function RailCallback({ locale, tour, format, zalo, whatsapp }: { locale: Locale; tour: string; format?: TourFormat; zalo: string; whatsapp: string }) {
  const t = translator(locale);
  const [state, action, pending] = useActionState(submitCallback, initial);
  const [tel, setTel] = useState("");
  const [bad, setBad] = useState(false);
  const done = state.status === "success";
  const serverError = state.status === "error" ? state.error : null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (!phoneOk(tel)) {
      event.preventDefault();
      setBad(true);
    }
  }

  const error = bad
    ? t("Please check the phone number.", "Số điện thoại chưa đúng, anh/chị kiểm tra lại giúp.", "전화번호를 확인해 주세요.")
    : serverError === "rate"
      ? t("Too many requests — please message us below.", "Gửi hơi nhiều lần — nhắn Zalo/WhatsApp bên dưới nhé.", "요청이 많습니다 — 아래로 문의해 주세요.")
      : serverError
        ? t("Could not send, please try again.", "Chưa gửi được, anh/chị thử lại nhé.", "전송 실패, 다시 시도해 주세요.")
        : "";

  return (
    <div className="rc">
      {done ? (
        <div className="rc-done" role="status">
          <span className="rc-done-mark" aria-hidden="true">
            <Icon name="check" />
          </span>
          <div>
            <b>{t("Thank you! Request received.", "Cảm ơn anh/chị! Đã nhận yêu cầu.", "감사합니다! 접수되었습니다.")}</b>
            <p>
              {t("Our team will call", "Nhân viên của chúng tôi sẽ liên hệ số", "담당자가")} <strong>{tel}</strong>{" "}
              {t("as soon as possible.", "trong thời gian sớm nhất.", "번호로 곧 연락드립니다.")}
            </p>
          </div>
        </div>
      ) : (
        <form className="rc-form" action={action} onSubmit={onSubmit} noValidate>
          <label className="rc-label" htmlFor="rc-phone">
            {t("Leave your number — we'll call you back", "Để lại số điện thoại — bên mình gọi lại tư vấn", "전화번호를 남겨 주시면 연락드립니다")}
          </label>
          <div className={`rc-row${bad ? " is-bad" : ""}`}>
            <Icon name="phone" />
            <input
              id="rc-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={30}
              value={tel}
              onChange={(e) => {
                setTel(e.target.value);
                setBad(false);
              }}
              placeholder={t("Your phone / WhatsApp", "Số điện thoại / Zalo", "전화번호 / WhatsApp")}
              aria-invalid={bad || undefined}
              required
            />
            <button type="submit" disabled={pending}>
              {pending ? "…" : t("Send", "Gửi", "보내기")}
            </button>
          </div>
          <input type="hidden" name="nameOptional" value="1" />
          <input type="hidden" name="tour" value={tour} />
          {format && <input type="hidden" name="format" value={format} />}
          <input type="hidden" name="lang" value={locale} />
          <div className="qc-hp" aria-hidden="true">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <p className="rc-error" role="alert">
            {error}
          </p>
        </form>
      )}

      <div className="rc-chat">
        <a href={zalo} target="_blank" rel="noopener noreferrer" className="rc-zalo">
          <b aria-hidden="true">Z</b> Zalo
        </a>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rc-wa">
          <WhatsAppIcon /> WhatsApp
        </a>
      </div>
    </div>
  );
}
