"use client";

import Image from "next/image";
import { useActionState, useState, type FormEvent } from "react";
import { submitBooking, type BookingState } from "@/app/[lang]/actions";
import { translator, type Locale } from "@/lib/i18n";
import { vehicleForGuests } from "@/lib/trip-planner";
import { Icon } from "../icons";

type Option = { id: string; label: string };
type Draft = { name: string; nationality: string; contact: string; serviceId: string; date: string; guests: number; pickup: string; notes: string };
type Step = 0 | 1 | 2 | 3 | 4;
const STEPS = 5;

/**
 * Free-consultation intake, one question at a time with a live "trip profile".
 * Sends a normal booking request (same server action and validation as every other form).
 */
export function ConsultWizard({
  locale,
  services,
  minDate,
  initialService = "",
  contact,
}: {
  locale: Locale;
  services: Option[];
  minDate: string;
  initialService?: string;
  contact: { whatsapp: string; zalo: string; phone: string; phoneHref: string };
}) {
  const t = translator(locale);
  const [state, action, pending] = useActionState<BookingState, FormData>(submitBooking, { status: "idle" });
  const [step, setStep] = useState<Step>(0);
  const [hint, setHint] = useState<string | null>(null);
  const [d, setD] = useState<Draft>({
    name: "",
    nationality: "",
    contact: "",
    serviceId: services.some((s) => s.id === initialService) ? initialService : "",
    date: "",
    guests: 2,
    pickup: "",
    notes: "",
  });
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setD((prev) => ({ ...prev, [key]: value }));
    setHint(null);
  };

  const prompts: { q: string; sub: string }[] = [
    {
      q: t("Hello! May I have your name?", "Xin chào! Quý khách cho em xin tên để tiện xưng hô nhé?", "안녕하세요! 성함을 알려주시겠어요?"),
      sub: t("It takes about a minute — no payment, no deposit.", "Chỉ mất khoảng 1 phút — không thanh toán, không đặt cọc.", "1분이면 충분해요. 결제나 선금은 없습니다."),
    },
    {
      q: t("Where should we send your itinerary?", "Anh Lâm sẽ gửi lịch trình & báo giá qua đâu ạ?", "일정과 견적을 어디로 보내드릴까요?"),
      sub: t("WhatsApp, Zalo or email — whatever you check most.", "Số Zalo, WhatsApp hoặc email — kênh quý khách hay dùng nhất.", "WhatsApp 또는 이메일 — 자주 확인하시는 곳으로요. (한국어로 적으셔도 돼요)"),
    },
    {
      q: t("Which journey interests you?", "Quý khách quan tâm hành trình nào?", "어떤 여행에 관심 있으세요?"),
      sub: t("Not sure yet? Pick “tailor-made” and we will suggest one.", "Chưa chắc? Chọn hành trình gần nhất, anh Lâm sẽ tư vấn thêm.", "아직 모르시겠다면 가장 가까운 것을 고르세요. 상담으로 맞춰 드려요."),
    },
    {
      q: t("When are you travelling, and how many guests?", "Quý khách dự định đi ngày nào, mấy người ạ?", "언제, 몇 분이 여행하시나요?"),
      sub: t("We match the car to your group (4, 7 or 16 seats).", "Xe được chọn theo số khách (4, 7 hoặc 16 chỗ).", "인원에 맞춰 4·7·16인승 차량을 배정해요."),
    },
    {
      q: t("Last step: pickup point and any wishes?", "Bước cuối: điểm đón và mong muốn của quý khách?", "마지막으로 픽업 장소와 원하시는 점을 알려주세요."),
      sub: t("Hotel name or flight — plus anything we should know.", "Tên khách sạn hoặc chuyến bay — và bất cứ điều gì anh Lâm nên biết.", "호텔 이름이나 항공편, 그리고 알아야 할 점을 적어주세요."),
    },
  ];

  function check(s: Step): string | null {
    if (s === 0 && !d.name.trim()) return t("Please enter your name.", "Quý khách vui lòng nhập tên.", "성함을 입력해 주세요.");
    if (s === 1 && d.contact.trim().length < 5) return t("Please enter a WhatsApp, Zalo or email.", "Vui lòng nhập Zalo, WhatsApp hoặc email.", "WhatsApp 또는 이메일을 입력해 주세요.");
    if (s === 2 && !d.serviceId) return t("Please choose a journey.", "Vui lòng chọn một hành trình.", "여행을 선택해 주세요.");
    if (s === 3 && (!d.date || d.date < minDate)) return t("Please choose a travel date from today.", "Vui lòng chọn ngày đi từ hôm nay trở đi.", "오늘 이후 날짜를 선택해 주세요.");
    if (s === 4 && !d.pickup.trim()) return t("Please tell us where to pick you up.", "Vui lòng cho biết điểm đón.", "픽업 장소를 알려주세요.");
    return null;
  }

  function next() {
    const problem = check(step);
    if (problem) return setHint(problem);
    setStep((s) => Math.min(STEPS - 1, s + 1) as Step);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Enter on an early step moves forward instead of sending.
    if (step < STEPS - 1) {
      e.preventDefault();
      next();
      return;
    }
    const problem = [0, 1, 2, 3, 4].map((s) => check(s as Step)).find(Boolean);
    if (problem) {
      e.preventDefault();
      setHint(problem);
    }
  }

  const serverError =
    state.status === "error"
      ? ({
          service: t("Please choose a journey.", "Vui lòng chọn hành trình.", "여행을 선택해 주세요."),
          date: t("Please choose a valid date.", "Ngày đi chưa hợp lệ.", "올바른 날짜를 선택해 주세요."),
          guests: t("Guests must be between 1 and 15.", "Số khách từ 1 đến 15.", "인원은 1~15명입니다."),
          seats: t("Too many guests for the car.", "Số khách vượt quá số ghế.", "차량 좌석보다 인원이 많아요."),
          pickup: t("Please add a pickup point.", "Vui lòng nhập điểm đón.", "픽업 장소를 입력해 주세요."),
          contact: t("Please check your name and contact.", "Vui lòng kiểm tra tên và liên hệ.", "성함과 연락처를 확인해 주세요."),
          invalid: t("Please check the details.", "Vui lòng kiểm tra lại thông tin.", "입력 내용을 확인해 주세요."),
          rate: t("Too many requests — please message us directly.", "Gửi quá nhiều lần — vui lòng nhắn trực tiếp cho chúng tôi.", "요청이 너무 많아요. 메신저로 직접 문의해 주세요."),
          server: t("Something went wrong — please message us directly.", "Có lỗi xảy ra — vui lòng nhắn trực tiếp cho chúng tôi.", "오류가 발생했어요. 메신저로 직접 문의해 주세요."),
        } as const)[state.error]
      : null;

  const serviceLabel = services.find((s) => s.id === d.serviceId)?.label ?? "";
  const profile: [string, string][] = [
    [t("Name", "Tên", "성함"), d.name],
    [t("Contact", "Liên hệ", "연락처"), d.contact],
    [t("Journey", "Hành trình", "여행"), serviceLabel],
    [t("Date", "Ngày đi", "날짜"), d.date ? `${d.date} · ${d.guests} ${t("guests", "khách", "명")}` : ""],
    [t("Pickup", "Điểm đón", "픽업"), d.pickup],
  ];
  const done = state.status === "success";
  const progress = done ? 100 : Math.round((step / STEPS) * 100);
  const whatsappText = done
    ? `${contact.whatsapp}?text=${encodeURIComponent(`${t("Hello Mr. Lam, my request reference is", "Chào anh Lâm, mã yêu cầu của tôi là", "안녕하세요 람 기사님, 요청 번호는")} ${state.reference}`)}`
    : contact.whatsapp;

  return (
    <div className="gd-consult">
      <div className="gd-consult-main">
        <div className="gd-consult-top">
          <span>{t("Free consultation", "Tư vấn miễn phí", "무료 상담")}</span>
          <span>{done ? "✓" : `${t("Question", "Câu", "질문")} ${step + 1}/${STEPS}`}</span>
        </div>
        <div className="gd-progress" aria-hidden="true">
          <i style={{ width: `${progress}%` }} />
        </div>

        {done ? (
          <div className="gd-success" role="status">
            <span className="gd-success-mark">
              <Icon name="check" />
            </span>
            <h3>{t("Thank you — request received!", "Cảm ơn quý khách — đã nhận yêu cầu!", "감사합니다. 요청이 접수되었어요!")}</h3>
            <p>
              {t(
                "Mr. Lam will reply with a personal itinerary and price shortly. Your reference:",
                "Anh Lâm sẽ sớm gửi lịch trình và báo giá riêng cho quý khách. Mã yêu cầu:",
                "람 기사님이 곧 맞춤 일정과 견적을 보내드려요. 요청 번호:",
              )}{" "}
              <code>{state.reference}</code>
            </p>
            <a className="gd-btn" href={whatsappText} target="_blank" rel="noopener">
              {t("Message us on WhatsApp", "Nhắn WhatsApp để nhận nhanh hơn", "WhatsApp으로 바로 문의")}
            </a>
          </div>
        ) : (
          <form className="gd-form" action={action} onSubmit={onSubmit} noValidate>
            <div className="gd-bubble" aria-live="polite">
              <span className="gd-bubble-avatar">
                <Image src="/images/travel-concierge.png" alt="" fill sizes="48px" />
              </span>
              <p>
                {prompts[step].q}
                <small>{prompts[step].sub}</small>
              </p>
            </div>

            {step === 0 && (
              <div className="gd-row">
                <label>
                  {t("Your name", "Họ tên", "성함")}
                  <input value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={120} autoComplete="name" placeholder={t("e.g. Sarah Johnson", "VD: Nguyễn Minh Anh", "예: 김지은")} />
                </label>
                <label>
                  {t("Country (optional)", "Quốc tịch (không bắt buộc)", "국적 (선택)")}
                  <input value={d.nationality} onChange={(e) => set("nationality", e.target.value)} maxLength={100} autoComplete="country-name" />
                </label>
              </div>
            )}
            {step === 1 && (
              <label>
                {t("WhatsApp / Zalo / email", "Zalo / WhatsApp / email", "WhatsApp / 이메일")}
                <input autoFocus value={d.contact} onChange={(e) => set("contact", e.target.value)} maxLength={160} placeholder="+84 … / name@email.com" />
              </label>
            )}
            {step === 2 && (
              <div className="gd-choices" role="group" aria-label={t("Journey", "Hành trình", "여행")}>
                {services.map((s) => (
                  <button key={s.id} type="button" className="gd-choice" aria-pressed={d.serviceId === s.id} onClick={() => set("serviceId", s.id)}>
                    {s.label}
                  </button>
                ))}
              </div>
            )}
            {step === 3 && (
              <div className="gd-row">
                <label>
                  {t("Travel date", "Ngày đi", "여행 날짜")}
                  <input autoFocus type="date" min={minDate} value={d.date} onChange={(e) => set("date", e.target.value)} />
                </label>
                <label>
                  {t("Guests", "Số khách", "인원")}
                  <select value={d.guests} onChange={(e) => set("guests", Number(e.target.value))}>
                    {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {step === 4 && (
              <>
                <label>
                  {t("Pickup point", "Điểm đón", "픽업 장소")}
                  <input autoFocus value={d.pickup} onChange={(e) => set("pickup", e.target.value)} maxLength={250} placeholder={t("Hotel name or flight number", "Tên khách sạn hoặc số hiệu chuyến bay", "호텔 이름 또는 항공편")} />
                </label>
                <label>
                  {t("Your wishes (optional)", "Mong muốn thêm (không bắt buộc)", "요청 사항 (선택)")}
                  <textarea rows={3} value={d.notes} onChange={(e) => set("notes", e.target.value)} maxLength={2000} placeholder={t("Children, elderly, food, photo stops…", "Có trẻ nhỏ, người lớn tuổi, ăn uống, điểm chụp ảnh…", "아이 동반, 어르신, 음식, 사진 명소…")} />
                </label>
              </>
            )}

            {/* what the server receives */}
            <input type="hidden" name="name" value={d.name} />
            <input type="hidden" name="nationality" value={d.nationality} />
            <input type="hidden" name="contact" value={d.contact} />
            <input type="hidden" name="serviceId" value={d.serviceId} />
            <input type="hidden" name="date" value={d.date} />
            <input type="hidden" name="guests" value={d.guests} />
            <input type="hidden" name="vehicle" value={vehicleForGuests(d.guests)} />
            <input type="hidden" name="pickup" value={d.pickup} />
            <input type="hidden" name="notes" value={[t("[Consult form]", "[Form tư vấn]", "[상담 폼]"), d.notes].filter(Boolean).join(" ")} />
            <div className="honeypot" aria-hidden="true">
              <input name="website" tabIndex={-1} autoComplete="off" />
            </div>

            {(hint || serverError) && (
              <p className="gd-error" role="alert">
                {hint ?? serverError}
              </p>
            )}

            <div className="gd-consult-nav">
              <button type="button" className="gd-back" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1) as Step)}>
                ← {t("Back", "Quay lại", "이전")}
              </button>
              {step < STEPS - 1 ? (
                <button type="button" className="gd-btn" onClick={next}>
                  {t("Continue", "Tiếp tục", "다음")} <Icon name="arrow" />
                </button>
              ) : (
                <button type="submit" className="gd-btn" disabled={pending}>
                  {pending ? t("Sending…", "Đang gửi…", "전송 중…") : t("Send my request", "Gửi yêu cầu tư vấn", "상담 요청 보내기")}
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      <aside className="gd-profile" aria-label={t("Trip profile", "Hồ sơ chuyến đi", "여행 프로필")}>
        <h3>{t("Trip profile", "Hồ sơ chuyến đi", "여행 프로필")}</h3>
        <p>{t("Fills in as you answer.", "Tự cập nhật theo câu trả lời của quý khách.", "답변에 따라 자동으로 채워져요.")}</p>
        <dl>
          {profile.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd className={v ? undefined : "is-empty"}>{v || "—"}</dd>
            </div>
          ))}
        </dl>
        <div className="gd-profile-direct">
          <small>{t("Prefer to chat now?", "Muốn trao đổi ngay?", "바로 대화하고 싶으세요?")}</small>
          <a href={contact.whatsapp} target="_blank" rel="noopener">
            WhatsApp <Icon name="arrow" />
          </a>
          <a href={contact.zalo} target="_blank" rel="noopener">
            Zalo <Icon name="arrow" />
          </a>
          <a href={contact.phoneHref}>
            {contact.phone} <Icon name="phone" />
          </a>
        </div>
      </aside>
    </div>
  );
}
