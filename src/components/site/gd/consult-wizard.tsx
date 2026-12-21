"use client";

import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import { useActionState, useState, type FormEvent, type ReactNode } from "react";
import { submitBooking, type BookingState } from "@/app/[lang]/actions";
import { translator, type Locale } from "@/lib/i18n";
import { formatLabelVi, tourFormats, type TourFormat } from "@/lib/tour-formats";
import { vehicleForGuests } from "@/lib/trip-planner";
import { Icon } from "../icons";

type Option = { id: string; label: string };
type Draft = { name: string; nationality: string; contact: string; serviceId: string; date: string; guests: number; pickup: string; notes: string };
type Step = 0 | 1 | 2 | 3 | 4;
const STEPS = 5;

/** Photo cards floating around the mascot (all from the site's own photo set). */
const FLOATERS: { src: string; label: [string, string, string] }[] = [
  { src: "places/ba-na-hills.jpg", label: ["Golden Bridge", "Cầu Vàng", "골든브릿지"] },
  { src: "places/hoi-an-river.jpg", label: ["Hoi An", "Hội An", "호이안"] },
  { src: "places/hue.jpg", label: ["Hue", "Huế", "후에"] },
  { src: "places/road-trip.jpg", label: ["Private car", "Xe riêng", "전용 차량"] },
];

/**
 * Free-consultation studio: on the left a mascot "stage" that reacts to each question (speech bubble, listening tag,
 * tip card, floating photo cards); on the right a glass panel with progress, five step tabs, one question at a time
 * and the trip profile filling in. Sends a normal booking request (same server action and validation as every form).
 */
export function ConsultWizard({
  locale,
  services,
  minDate,
  initialService = "",
  initialFormat = "private",
  contact,
  crumbs,
}: {
  locale: Locale;
  services: Option[];
  minDate: string;
  initialService?: string;
  /** set when the guest came from the "Tour ghép" page: join-in or group tour (no picker — owner wants few choices) */
  initialFormat?: TourFormat;
  contact: { whatsapp: string; zalo: string; phone: string; phoneHref: string };
  /** Breadcrumb shown above the badge when the studio is the page hero. */
  crumbs?: ReactNode;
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

  const tabs = [t("Name", "Tên", "성함"), t("Contact", "Liên hệ", "연락처"), t("Where", "Đi đâu", "여행지"), t("Date", "Ngày", "날짜"), t("Wishes", "Nhu cầu", "요청")];
  const questions = [
    t("Your name", "Tên của bạn", "성함"),
    t("WhatsApp / Zalo / email", "Zalo / WhatsApp / email", "WhatsApp / 이메일"),
    t("Which journey?", "Bạn muốn đi đâu?", "어떤 여행인가요?"),
    t("Date & guests", "Ngày đi & số khách", "날짜 · 인원"),
    t("Pickup & wishes", "Điểm đón & mong muốn", "픽업 · 요청 사항"),
  ];
  const bubbles: { kicker: string; text: string }[] = [
    { kicker: t("Hello there", "Xin chào", "안녕하세요"), text: t("Tell me your name so we can chat like friends.", "Cho em biết tên để tư vấn thân thiện hơn nha.", "성함을 알려주시면 더 편하게 안내해 드릴게요.") },
    { kicker: t("Where to reply?", "Gửi qua đâu ạ?", "어디로 보내드릴까요?"), text: t("Mr. Lam sends your itinerary & price there.", "Anh Lâm sẽ gửi lịch trình & báo giá qua kênh này.", "람 기사님이 일정과 견적을 이곳으로 보내드려요.") },
    { kicker: t("Where shall we go?", "Mình đi đâu nhỉ?", "어디로 갈까요?"), text: t("Pick the closest journey — it can still change.", "Chọn hành trình gần ý nhất, vẫn đổi được sau nha.", "가장 가까운 여행을 골라 주세요. 나중에 바꿔도 돼요.") },
    { kicker: t("When do we leave?", "Khi nào khởi hành?", "언제 출발하세요?"), text: t("I'll match the car to your group.", "Em chọn xe vừa với số khách cho mình.", "인원에 맞는 차량을 골라 드릴게요.") },
    { kicker: t("Almost done!", "Sắp xong rồi!", "거의 다 됐어요!"), text: t("Where do we pick you up, and anything we should know?", "Mình đón ở đâu, và có mong muốn gì thêm không ạ?", "어디서 픽업할까요? 알아야 할 점도 적어 주세요.") },
  ];
  const tips: { title: string; text: string }[] = [
    { title: t("Getting to know you", "Làm quen trước", "먼저 인사해요"), text: t("About a minute — no payment, no deposit.", "Chỉ mất khoảng 1 phút — không thanh toán, không đặt cọc.", "1분이면 충분해요. 결제나 선금은 없어요.") },
    { title: t("One channel is enough", "Một kênh là đủ", "연락처 하나면 충분해요"), text: t("Whatever you check most often.", "Kênh quý khách hay xem nhất là được.", "자주 확인하시는 곳이면 돼요.") },
    { title: t("Not sure yet?", "Chưa chắc chắn?", "아직 고민 중이세요?"), text: t("Choose the closest one; Mr. Lam will tailor it.", "Chọn hành trình gần nhất, anh Lâm sẽ tư vấn thêm.", "가장 가까운 것을 고르면 람 기사님이 맞춰 드려요.") },
    { title: t("4, 7 or 16 seats", "Xe 4, 7 hoặc 16 chỗ", "4·7·16인승"), text: t("The driver takes one seat, so each car carries one guest fewer.", "Tài xế ngồi một ghế, nên mỗi xe chở ít hơn số chỗ một khách.", "기사님이 한 자리를 쓰므로 좌석 수보다 1명 적게 탑승해요.") },
    { title: t("Hotel or flight", "Khách sạn hoặc chuyến bay", "호텔 또는 항공편"), text: t("Children, elderly, food, photo stops — tell us anything.", "Trẻ nhỏ, người lớn tuổi, ăn uống, điểm chụp ảnh… cứ dặn nhé.", "아이 동반, 어르신, 음식, 사진 명소 등 무엇이든 알려주세요.") },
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
    setHint(null);
    setStep((s) => Math.min(STEPS - 1, s + 1) as Step);
  }

  function goTo(target: Step) {
    // tabs: go back freely, go forward only through answered steps
    for (let s = 0; s < target; s++) {
      const problem = check(s as Step);
      if (problem) {
        setStep(s as Step);
        return setHint(problem);
      }
    }
    setHint(null);
    setStep(target);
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

  const chosen = services.find((s) => s.id === d.serviceId);
  const special = initialFormat !== "private" ? initialFormat : null;
  const serviceLabel = [chosen?.label, special && tourFormats[special].name[locale]].filter(Boolean).join(" · ");
  const empty = t("Not yet", "Chưa nhập", "미입력");
  const profile: [string, string][] = [
    [t("Name", "Tên", "성함"), d.name],
    [t("Contact", "Liên hệ", "연락처"), d.contact],
    [t("Where", "Đi đâu", "여행"), serviceLabel],
    [t("Date", "Ngày", "날짜"), d.date ? `${d.date} · ${d.guests} ${t("guests", "khách", "명")}` : ""],
    [t("Pickup", "Điểm đón", "픽업"), d.pickup],
    [t("Wishes", "Nhu cầu", "요청"), d.notes],
  ];
  const done = state.status === "success";
  const answered = [d.name.trim(), d.contact.trim().length >= 5, d.serviceId, d.date, d.pickup.trim()].filter(Boolean).length;
  const percent = done ? 100 : Math.round((answered / STEPS) * 100);
  const currentValue = [d.name, d.contact, d.serviceId, d.date, d.pickup][step];
  const firstName = d.name.trim().split(/\s+/).pop() ?? "";
  const whatsappText = done
    ? `${contact.whatsapp}?text=${encodeURIComponent(`${t("Hello Mr. Lam, my request reference is", "Chào anh Lâm, mã yêu cầu của tôi là", "안녕하세요 람 기사님, 요청 번호는")} ${state.reference}`)}`
    : contact.whatsapp;

  return (
    <div className="cw">
      {/* ---------- intro ---------- */}
      <div className="cw-intro">
        {crumbs}
        <p className="cw-badge">
          <span aria-hidden="true">✦</span> {t("Free consultation · Da Nang Private Driver-Guide", "Tư vấn miễn phí · Da Nang Private Driver-Guide", "무료 상담 · Da Nang Private Driver-Guide")}
        </p>
        <h2 className="cw-title">
          {t("Tell us about your trip", "Kể chúng tôi nghe chuyến đi", "여행 이야기를 들려주세요")}
          <em>{t("Mr. Lam plans it your way", "Anh Lâm dựng lịch hợp gu", "람 기사님이 취향대로")}</em>
        </h2>
        <p className="cw-lead">
          {t(
            "Answer one short question at a time — the assistant replies on screen and gathers everything into a trip profile for Mr. Lam. No deposit.",
            "Điền từng ý ngắn, trợ lý phản hồi ngay trên màn hình và gom thông tin thành hồ sơ để anh Lâm gửi lịch trình & báo giá riêng. Không đặt cọc.",
            "짧은 질문에 하나씩 답하면 도우미가 화면에서 바로 답하고, 람 기사님께 보낼 여행 프로필로 정리해 드려요. 선금 없음.",
          )}
        </p>
        <ul className="cw-chips">
          <li>
            <Image src="/images/places/ba-na-hills.jpg" alt="" width={44} height={44} />
            {t("Golden Bridge", "Cầu Vàng", "골든브릿지")}
          </li>
          <li>
            <Image src="/images/team/mr-lam-portrait.webp" alt="" width={44} height={44} />
            {t("With Mr. Lam", "Anh Lâm đồng hành", "람 기사님과 함께")}
          </li>
          <li>
            <Image src="/images/places/road-trip.jpg" alt="" width={44} height={44} />
            {t("4–16 seat cars", "Xe riêng 4–16 chỗ", "4~16인승 차량")}
          </li>
        </ul>
      </div>

      {/* ---------- mascot stage ---------- */}
      <div className="cw-stage" aria-hidden="true">
        <span className={`cw-listen${currentValue ? " is-got" : ""}`}>
          {done ? t("All received", "Đã nhận đủ", "모두 접수됨") : currentValue ? t("Got it ✓", "Đã ghi nhận ✓", "확인했어요 ✓") : t("Listening", "Đang lắng nghe", "듣고 있어요")}
        </span>
        {FLOATERS.map((f, i) => (
          <figure key={f.src} className={`cw-float is-${i}`}>
            <span>
              <Image src={imgPath(f.src)} alt="" fill sizes="120px" />
            </span>
            <figcaption>{t(...f.label)}</figcaption>
          </figure>
        ))}
        {/* the illustrated greeter in the brand polo (owner, 2026-12-10: the real photo cut-out looked out of place here) */}
        <div className="cw-mascot cw-greeter">
          <Image src="/images/greeter.webp" alt="" fill sizes="(max-width: 720px) 74vw, 340px" />
        </div>
        <div className="cw-say" key={`say-${step}-${done}`}>
          <span className="cw-say-ico">👋</span>
          <p>
            <small>{done ? t("Thank you!", "Cảm ơn quý khách!", "감사합니다!") : bubbles[step].kicker}</small>
            {done
              ? t("Mr. Lam will message you very soon.", "Anh Lâm sẽ nhắn cho quý khách ngay nhé.", "람 기사님이 곧 연락드릴게요.")
              : firstName && step > 0
                ? `${firstName}${locale === "vi" ? " ơi" : ""}, ${bubbles[step].text.charAt(0).toLowerCase()}${bubbles[step].text.slice(1)}`
                : bubbles[step].text}
          </p>
        </div>
        <div className="cw-tip">
          <b>{tips[step].title}</b>
          <span>{tips[step].text}</span>
        </div>
        <ol className="cw-dots">
          {tabs.map((tab, i) => (
            <li key={tab} className={i === step ? "is-on" : i < step ? "is-done" : undefined} />
          ))}
        </ol>
      </div>

      {/* ---------- glass panel ---------- */}
      <div className="cw-panel">
        <div className="cw-progress">
          <div>
            <small>{t("Profile progress", "Tiến độ hồ sơ", "프로필 진행도")}</small>
            <p>
              <b>{percent}%</b> {t("complete", "hoàn tất", "완료")}
            </p>
          </div>
          <span className="cw-plane" aria-hidden="true">
            <Icon name="plane" />
          </span>
        </div>
        <div className="cw-bar" aria-hidden="true">
          <i style={{ width: `${percent}%` }} />
        </div>

        {done ? (
          <div className="cw-success" role="status">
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
            <a className="cw-next" href={whatsappText} target="_blank" rel="noopener">
              {t("Message us on WhatsApp", "Nhắn WhatsApp để nhận nhanh hơn", "WhatsApp으로 바로 문의")}
            </a>
          </div>
        ) : (
          <form className="cw-form" action={action} onSubmit={onSubmit} noValidate>
            <ol className="cw-tabs">
              {tabs.map((tab, i) => (
                <li key={tab}>
                  <button
                    type="button"
                    className={i === step ? "is-on" : i < step ? "is-done" : undefined}
                    aria-current={i === step ? "step" : undefined}
                    onClick={() => goTo(i as Step)}
                  >
                    <small>{i < step ? "✓" : `0${i + 1}`}</small>
                    {tab}
                  </button>
                </li>
              ))}
            </ol>

            <div className="cw-q">
              <span className="cw-q-num">0{step + 1}</span>
              <div>
                <small>
                  {t("Question", "Câu", "질문")} {step + 1}/{STEPS}
                </small>
                <h3>{questions[step]}</h3>
              </div>
            </div>

            <div className="cw-field" key={step}>
              {step === 0 && (
                <>
                  <input aria-label={questions[0]} value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={120} autoComplete="name" placeholder={t("e.g. Sarah Johnson", "Ví dụ: Anh Tiến", "예: 김지은")} />
                  <input
                    className="is-small"
                    aria-label={t("Country (optional)", "Quốc tịch (không bắt buộc)", "국적 (선택)")}
                    value={d.nationality}
                    onChange={(e) => set("nationality", e.target.value)}
                    maxLength={100}
                    autoComplete="country-name"
                    placeholder={t("Country (optional)", "Quốc tịch (không bắt buộc)", "국적 (선택)")}
                  />
                </>
              )}
              {step === 1 && <input autoFocus aria-label={questions[1]} value={d.contact} onChange={(e) => set("contact", e.target.value)} maxLength={160} placeholder="+84 … / name@email.com" />}
              {step === 2 && (
                <div className="cw-choices" role="group" aria-label={questions[2]}>
                  {services.map((s) => (
                    <button key={s.id} type="button" aria-pressed={d.serviceId === s.id} onClick={() => set("serviceId", s.id)}>
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
              {step === 3 && (
                <div className="cw-row">
                  <input autoFocus type="date" aria-label={t("Travel date", "Ngày đi", "여행 날짜")} min={minDate} value={d.date} onChange={(e) => set("date", e.target.value)} />
                  <div className="cw-stepper" role="group" aria-label={t("Guests", "Số khách", "인원")}>
                    <button type="button" onClick={() => set("guests", Math.max(1, d.guests - 1))} disabled={d.guests <= 1} aria-label={t("Fewer guests", "Bớt một khách", "인원 줄이기")}>
                      −
                    </button>
                    <output aria-live="polite">
                      {d.guests} <small>{t("guests", "khách", "명")}</small>
                    </output>
                    <button type="button" onClick={() => set("guests", Math.min(15, d.guests + 1))} disabled={d.guests >= 15} aria-label={t("More guests", "Thêm một khách", "인원 늘리기")}>
                      +
                    </button>
                  </div>
                  <small className="cw-car">
                    <Icon name="car" /> {t(`${vehicleForGuests(d.guests)}-seat car`, `Xe ${vehicleForGuests(d.guests)} chỗ`, `${vehicleForGuests(d.guests)}인승 차량`)}
                  </small>
                </div>
              )}
              {step === 4 && (
                <>
                  <input autoFocus aria-label={t("Pickup point", "Điểm đón", "픽업 장소")} value={d.pickup} onChange={(e) => set("pickup", e.target.value)} maxLength={250} placeholder={t("Hotel name or flight number", "Tên khách sạn hoặc số hiệu chuyến bay", "호텔 이름 또는 항공편")} />
                  <textarea aria-label={t("Your wishes (optional)", "Mong muốn thêm (không bắt buộc)", "요청 사항 (선택)")} rows={2} value={d.notes} onChange={(e) => set("notes", e.target.value)} maxLength={2000} placeholder={t("Your wishes (optional)", "Mong muốn thêm (không bắt buộc)", "요청 사항 (선택)")} />
                </>
              )}
            </div>

            {/* what the server receives */}
            <input type="hidden" name="name" value={d.name} />
            <input type="hidden" name="nationality" value={d.nationality} />
            <input type="hidden" name="contact" value={d.contact} />
            <input type="hidden" name="serviceId" value={d.serviceId} />
            <input type="hidden" name="date" value={d.date} />
            <input type="hidden" name="guests" value={d.guests} />
            <input type="hidden" name="vehicle" value={vehicleForGuests(d.guests)} />
            <input type="hidden" name="pickup" value={d.pickup} />
            <input type="hidden" name="notes" value={[t("[Consult form]", "[Form tư vấn]", "[상담 폼]"), special && `[Hình thức: ${formatLabelVi(special)}]`, d.notes].filter(Boolean).join(" ")} />
            <div className="honeypot" aria-hidden="true">
              <input name="website" tabIndex={-1} autoComplete="off" />
            </div>

            {(hint || serverError) && (
              <p className="cw-error" role="alert">
                {hint ?? serverError}
              </p>
            )}

            <div className="cw-nav">
              <button type="button" className="cw-back" disabled={step === 0} onClick={() => goTo(Math.max(0, step - 1) as Step)}>
                ‹ {t("Back", "Quay lại", "이전")}
              </button>
              {step < STEPS - 1 ? (
                <button type="button" className="cw-next" onClick={next}>
                  {t("Continue", "Tiếp tục", "다음")} <SendIcon />
                </button>
              ) : (
                <button type="submit" className="cw-next" disabled={pending}>
                  {pending ? t("Sending…", "Đang gửi…", "전송 중…") : t("Send my request", "Gửi yêu cầu tư vấn", "상담 요청 보내기")} <SendIcon />
                </button>
              )}
            </div>
          </form>
        )}

        <div className="cw-profile" role="group" aria-label={t("Trip profile", "Hồ sơ chuyến đi", "여행 프로필")}>
          <div className="cw-profile-head">
            <h3>{t("Trip profile", "Hồ sơ chuyến đi", "여행 프로필")}</h3>
            <span>
              <Icon name="shield" /> {t("Private", "Bảo mật", "비공개")}
            </span>
          </div>
          <dl>
            {profile.map(([k, v]) => (
              <div key={k} className={v ? "is-filled" : undefined}>
                <dt>{k}:</dt>
                <dd>{v || empty}</dd>
              </div>
            ))}
          </dl>
          <p className="cw-direct">
            {t("Prefer to chat now?", "Muốn trao đổi ngay?", "바로 대화하고 싶으세요?")}{" "}
            <a href={contact.whatsapp} target="_blank" rel="noopener">
              WhatsApp
            </a>{" "}
            ·{" "}
            <a href={contact.zalo} target="_blank" rel="noopener">
              Zalo
            </a>{" "}
            · <a href={contact.phoneHref}>{contact.phone}</a>
          </p>
        </div>
      </div>
    </div>
  );
}

const SendIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true" className="cw-send">
    <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" strokeLinejoin="round" />
  </svg>
);
