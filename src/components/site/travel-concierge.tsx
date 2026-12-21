"use client";

import { useActionState, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { submitCallback, type CallbackState } from "@/app/[lang]/actions";
import { translator, type Locale } from "@/lib/i18n";
import { OPEN_PLANNER_EVENT } from "@/lib/trip-planner";
import { FacebookIcon, GoogleMapsIcon, Icon, WhatsAppIcon } from "./icons";
import { Mascot } from "./mascot";
import { QrCards, type QrCodes } from "./qr-cards";

type Props = {
  locale: Locale;
  whatsapp: string;
  zalo: string;
  phone: string;
  phoneDisplay: string;
  facebook: string;
  /** the office on Google Maps */
  maps: string;
  /** server-rendered QR codes for the thank-you screen */
  qr?: QrCodes;
};

type Topic = "tour" | "guide" | "tickets" | "other";
type FieldError = "name" | "phone" | null;

const initial: CallbackState = { status: "idle" };
const phoneOk = (value: string) => {
  const digits = value.replace(/\D/g, "");
  return /^\+?[\d\s().-]+$/.test(value.trim()) && digits.length >= 8 && digits.length <= 15;
};

/**
 * Floating "quick consult" helper: the greeter character opens a small card with just a name and a phone
 * number. The request is saved as a new booking request (source "callback") for staff to call back.
 */
export function TravelConcierge({ locale, whatsapp, zalo, phone, phoneDisplay, facebook, maps, qr }: Props) {
  const t = translator(locale);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [greeting, setGreeting] = useState(false);
  const [name, setName] = useState("");
  const [tel, setTel] = useState("");
  const [topic, setTopic] = useState<Topic | "">("");
  const [fieldError, setFieldError] = useState<FieldError>(null);
  const [page, setPage] = useState("");
  const [state, action, pending] = useActionState(submitCallback, initial);
  // "Send another" hides the current result; the next submission produces a new state object and shows again
  const [cleared, setCleared] = useState<CallbackState>(initial);
  const shown = state === cleared ? initial : state;

  const launcher = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const storageKey = `dndg:greeting:v2:${locale}`;
  const done = shown.status === "success";
  const serverError = shown.status === "error" ? shown.error : null;
  const error: FieldError | "rate" | "server" = fieldError ?? serverError;

  const topics: [Topic, string][] = [
    ["tour", t("Private tour", "Tour riêng", "프라이빗 투어")],
    ["guide", t("Driver-guide", "Tài xế kiêm HDV", "기사 겸 가이드")],
    ["tickets", t("Tickets & hotels", "Vé & khách sạn", "티켓·호텔")],
    ["other", t("Something else", "Khác", "기타")],
  ];

  function dismissGreeting() {
    setGreeting(false);
    try {
      sessionStorage.setItem(storageKey, "dismissed");
    } catch {
      /* Storage may be disabled. */
    }
  }

  function openPanel() {
    dismissGreeting();
    setMinimized(false);
    setPage(window.location.pathname);
    setOpen(true);
  }

  function closePanel() {
    setOpen(false);
    launcher.current?.focus();
  }

  function again() {
    setCleared(state);
    setName("");
    setTel("");
    setTopic("");
    setFieldError(null);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (name.trim().length < 2) {
      event.preventDefault();
      setFieldError("name");
      nameInput.current?.focus();
    } else if (!phoneOk(tel)) {
      event.preventDefault();
      setFieldError("phone");
      event.currentTarget.querySelector<HTMLInputElement>("input[name=phone]")?.focus();
    } else {
      setFieldError(null);
    }
  }

  const openRef = useRef(openPanel);
  useEffect(() => {
    openRef.current = openPanel;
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
    const onOpen = () => openRef.current();
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-planner]")) return;
      event.preventDefault();
      openRef.current();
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
    (done ? doneHeading.current : nameInput.current)?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, done]);

  // Vietnamese names put the given name last ("Trần Thị Mai" → "Mai"); English names put it first
  const words = (done ? shown.name : name).trim().split(" ").filter(Boolean);
  const firstName = (locale === "vi" ? words.at(-1) : words[0]) ?? "";
  const errorText =
    error === "name"
      ? t("Please enter your name.", "Anh/chị vui lòng nhập họ tên.", "성함을 입력해 주세요.")
      : error === "phone"
        ? t(
            "Please enter a valid phone number (with country code if outside Vietnam).",
            "Số điện thoại chưa đúng — anh/chị kiểm tra lại giúp (khách nước ngoài thêm mã quốc gia).",
            "올바른 전화번호를 입력해 주세요 (해외 번호는 국가번호 포함).",
          )
        : error === "rate"
          ? t(
              "Too many requests just now. Please message us on Zalo or WhatsApp below.",
              "Anh/chị gửi hơi nhiều lần. Vui lòng nhắn Zalo hoặc WhatsApp bên dưới nhé.",
              "요청이 너무 많습니다. 아래 WhatsApp으로 연락해 주세요.",
            )
          : error === "server"
            ? t(
                "Something went wrong. Please try again or message us directly.",
                "Có lỗi khi gửi. Anh/chị thử lại hoặc nhắn trực tiếp giúp mình nhé.",
                "전송 중 오류가 발생했습니다. 다시 시도하거나 직접 연락해 주세요.",
              )
            : "";

  return (
    <div className={`travel-concierge${minimized ? " is-minimized" : ""}${open ? " is-open" : ""}`}>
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
          <button type="button" className="greeting-message" onClick={openPanel}>
            <small className="greeting-tag">{t("Quick consult", "Tư vấn nhanh", "빠른 상담")}</small>
            <b>{t("Hello, welcome!", "Xin chào anh/chị!", "안녕하세요!")} 👋</b>
            <span>
              {t(
                "Leave your name and phone number and our team will call you back.",
                "Để lại tên và số điện thoại, nhân viên bên mình sẽ gọi lại tư vấn nhé.",
                "성함과 전화번호를 남겨 주시면 담당자가 연락드립니다.",
              )}
            </span>
          </button>
        </div>
      ) : null}

      {open ? (
        <>
          <div className="qc-backdrop" onClick={closePanel} aria-hidden="true" />
          <section id={`${titleId}-panel`} className="qc" role="dialog" aria-labelledby={titleId}>
            <div className="qc-head">
              <span className="qc-figure" aria-hidden="true">
                <Mascot sizes="140px" />
              </span>
              <div className="qc-head-text">
                <small className="greeting-tag">{t("Da Nang Private Driver-Guide", "Da Nang Private Driver-Guide", "Da Nang Private Driver-Guide")}</small>
                <h2 id={titleId}>{done ? t("Request received", "Đã nhận yêu cầu", "요청 접수 완료") : t("Quick consult", "Tư vấn nhanh", "빠른 상담")}</h2>
                <p>
                  {done
                    ? t("Our team will be in touch shortly.", "Nhân viên sẽ liên hệ anh/chị sớm.", "곧 연락드리겠습니다.")
                    : t("Just your name & phone — we call you back.", "Chỉ cần tên & số điện thoại — bên mình gọi lại.", "성함과 전화번호만 남겨 주세요.")}
                </p>
              </div>
              <button type="button" className="qc-close" onClick={closePanel} aria-label={t("Close", "Đóng", "닫기")}>
                ×
              </button>
            </div>

            {done ? (
              <div className="qc-done" role="status">
                <span className="qc-done-mark" aria-hidden="true">
                  <Icon name="check" />
                </span>
                <h3 ref={doneHeading} tabIndex={-1}>
                  {t(`Thank you${firstName ? `, ${firstName}` : ""}!`, `Cảm ơn ${firstName || "anh/chị"}!`, `감사합니다${firstName ? `, ${firstName}님` : ""}!`)}
                </h3>
                <p>
                  {t(
                    "We have your request. A member of our team will contact you",
                    "Bên mình đã nhận được yêu cầu. Nhân viên của chúng tôi sẽ liên hệ với anh/chị",
                    "요청이 접수되었습니다. 담당 직원이",
                  )}{" "}
                  {tel ? (
                    <>
                      {t("on", "qua số", "")} <b>{tel}</b>{" "}
                    </>
                  ) : null}
                  {t("as soon as possible.", "trong thời gian sớm nhất.", "번호로 최대한 빨리 연락드리겠습니다.")}
                </p>
                {shown.reference !== "DN-RECEIVED" ? (
                  <p className="qc-ref">
                    {t("Request code", "Mã yêu cầu", "요청 번호")} <code>{shown.reference}</code>
                  </p>
                ) : null}
                <p className="qc-tip">
                  {t(
                    "Prefer to chat now? Message us directly:",
                    "Muốn trao đổi ngay? Nhắn trực tiếp cho bên mình:",
                    "지금 바로 문의하시려면:",
                  )}
                </p>
                <QrCards t={t} zalo={zalo} whatsapp={whatsapp} qr={qr} />
                <div className="qc-done-actions">
                  <button type="button" className="qc-link" onClick={again}>
                    {t("Send another request", "Gửi yêu cầu khác", "다른 요청 보내기")}
                  </button>
                  <button type="button" className="qc-submit is-ghost" onClick={closePanel}>
                    {t("Close", "Đóng", "닫기")}
                  </button>
                </div>
              </div>
            ) : (
              <form className="qc-form" action={action} onSubmit={onSubmit} noValidate>
                <label className={`qc-field${error === "name" ? " is-bad" : ""}`}>
                  <span>{t("Your name", "Họ và tên", "성함")}</span>
                  <input
                    ref={nameInput}
                    name="name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      if (error === "name") setFieldError(null);
                    }}
                    autoComplete="name"
                    maxLength={80}
                    placeholder={t("e.g. Emma Wilson", "VD: Nguyễn Văn An", "예: 김민수")}
                    aria-invalid={error === "name" || undefined}
                    required
                  />
                </label>
                <label className={`qc-field${error === "phone" ? " is-bad" : ""}`}>
                  <span>{t("Phone / WhatsApp", "Số điện thoại / Zalo", "전화번호 / WhatsApp")}</span>
                  <input
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    value={tel}
                    onChange={(event) => {
                      setTel(event.target.value);
                      if (error === "phone") setFieldError(null);
                    }}
                    autoComplete="tel"
                    maxLength={30}
                    placeholder={t("+44 7700 900123", "0905 123 456", "+82 10 1234 5678")}
                    aria-invalid={error === "phone" || undefined}
                    required
                  />
                </label>

                <fieldset className="qc-topics">
                  <legend>{t("Interested in (optional)", "Anh/chị quan tâm (không bắt buộc)", "관심 분야 (선택)")}</legend>
                  <div>
                    {topics.map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={topic === id}
                        onClick={() => setTopic((current) => (current === id ? "" : id))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <input type="hidden" name="topic" value={topic} />
                <input type="hidden" name="lang" value={locale} />
                <input type="hidden" name="page" value={page} />
                <div className="qc-hp" aria-hidden="true">
                  <label>
                    Website
                    <input name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>

                <p className="qc-error" role="alert">
                  {errorText}
                </p>

                <button type="submit" className="qc-submit" disabled={pending}>
                  {pending ? t("Sending…", "Đang gửi…", "전송 중…") : t("Send", "Gửi", "보내기")}
                  <Icon name="arrow" />
                </button>
                <p className="qc-privacy">
                  <Icon name="shield" />
                  {t(
                    "Used only to contact you about your trip.",
                    "Thông tin chỉ dùng để liên hệ tư vấn chuyến đi.",
                    "여행 상담 연락에만 사용됩니다.",
                  )}
                </p>

                <div className="qc-or">
                  <span>{t("or message us directly", "hoặc nhắn trực tiếp", "또는 바로 문의")}</span>
                </div>
                <Direct t={t} whatsapp={whatsapp} zalo={zalo} phone={phone} phoneDisplay={phoneDisplay} />
              </form>
            )}
          </section>
        </>
      ) : null}

      {!open && !minimized ? (
        <div className="concierge-contacts" role="group" aria-label={t("Contact us", "Liên hệ", "문의")}>
          <a href={zalo} target="_blank" rel="noopener noreferrer" className="is-zalo">
            <b aria-hidden="true">Zalo</b>
            <span>Zalo</span>
          </a>
          <a href={phone} className="is-call">
            <Icon name="phone" />
            <span>
              {t("Call", "Gọi", "전화")} · {phoneDisplay}
            </span>
          </a>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="is-wa">
            <WhatsAppIcon />
            <span>WhatsApp</span>
          </a>
          <a href={facebook} target="_blank" rel="noopener noreferrer" className="is-fb">
            <FacebookIcon />
            <span>Facebook</span>
          </a>
          <a href={maps} target="_blank" rel="noopener noreferrer" className="is-maps">
            <GoogleMapsIcon />
            <span>Google Maps</span>
          </a>
        </div>
      ) : null}

      <div className="concierge-launcher-row">
        {!minimized && !open ? (
          <button type="button" className="concierge-caption" onClick={openPanel}>
            {t("Quick consult", "Tư vấn nhanh", "빠른 상담")}
            <small>{t("Leave your number, we call back", "Để lại SĐT, bên mình gọi lại", "번호를 남기면 연락드려요")}</small>
          </button>
        ) : null}
        <button
          ref={launcher}
          type="button"
          className="concierge-launcher"
          aria-label={t("Quick consult: leave your phone number", "Tư vấn nhanh: để lại số điện thoại", "빠른 상담: 전화번호 남기기")}
          aria-expanded={open}
          aria-controls={open ? `${titleId}-panel` : undefined}
          onClick={() => (open ? closePanel() : openPanel())}
        >
          <span className="concierge-mascot" aria-hidden="true">
            <Mascot sizes="120px" />
          </span>
          <span className="concierge-chat-mark" aria-hidden="true">
            <Icon name={open ? "check" : "phone"} />
          </span>
        </button>
        {!open && !minimized ? (
          <button
            type="button"
            className="concierge-minimize"
            aria-label={t("Minimize", "Thu gọn", "최소화")}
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

function Direct({
  t,
  whatsapp,
  zalo,
  phone,
  phoneDisplay,
}: {
  t: ReturnType<typeof translator>;
  whatsapp: string;
  zalo: string;
  phone: string;
  phoneDisplay: string;
}) {
  return (
    <div className="qc-direct">
      <a href={zalo} target="_blank" rel="noopener noreferrer" className="is-zalo">
        <b aria-hidden="true">Z</b>
        <span>Zalo</span>
      </a>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="is-wa">
        <WhatsAppIcon />
        <span>WhatsApp</span>
      </a>
      <a href={phone} className="is-call" aria-label={`${t("Call", "Gọi", "전화")} ${phoneDisplay}`}>
        <Icon name="phone" />
        <span>{t("Call", "Gọi", "전화")}</span>
      </a>
    </div>
  );
}
