"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { submitCallback, type CallbackState } from "@/app/[lang]/actions";
import { translator, type Locale } from "@/lib/i18n";
import { Icon, WhatsAppIcon } from "../icons";

export type FlyerItem = {
  id: string;
  name: string;
  duration: string;
  /** image URL (already through imgPath) */
  image: string;
  /** true: the printed programme; false: only a cover photo, the programme is on the tour page */
  flyer: boolean;
  /** the tour page in join mode */
  page: string;
  autoName?: boolean;
  nameSource?: string | null;
};

const phoneOk = (value: string) => {
  const digits = value.replace(/\D/g, "");
  return /^\+?[\d\s().-]+$/.test(value.trim()) && digits.length >= 8 && digits.length <= 15;
};

/**
 * The Tour ghép page (owner, 2026-12-21): every tour is its printed flyer — all the information is in the picture.
 * Tap the flyer → it opens large in a viewer to read (arrows go to the next flyer). "Đặt tour" → a small form asking only
 * name + phone; staff call back to confirm the date (saved as a request linked to the tour; the admin app chimes and shows it).
 */
export function FlyerWall({ locale, items, zalo, whatsapp }: { locale: Locale; items: FlyerItem[]; zalo: string; whatsapp: string }) {
  const t = translator(locale);
  const [view, setView] = useState<number | null>(null);
  const [book, setBook] = useState<FlyerItem | null>(null);
  const readable = items.map((item, i) => (item.flyer ? i : -1)).filter((i) => i >= 0);

  const step = (dir: 1 | -1) =>
    setView((current) => {
      if (current == null) return current;
      const at = readable.indexOf(current);
      return readable[(at + dir + readable.length) % readable.length];
    });

  return (
    <>
      <ul className="gd-flyers">
        {items.map((item, i) => (
          <li key={item.id} className={`gd-flyer${item.flyer ? "" : " is-cover"}`}>
            {item.flyer ? (
              <button type="button" className="gd-flyer-img" onClick={() => setView(i)} aria-label={t(`Read the ${item.name} programme`, `Xem lịch trình ${item.name}`, `${item.name} 일정 보기`)}>
                <Image src={item.image} alt="" fill priority={i < 4} sizes="(max-width: 520px) 92vw, (max-width: 1020px) 46vw, 300px" />
                <span className="gd-flyer-zoom" aria-hidden="true">
                  <ZoomIcon /> {t("Tap to read", "Bấm để xem rõ", "눌러서 크게 보기")}
                </span>
              </button>
            ) : (
              <Link className="gd-flyer-img" href={item.page}>
                <Image src={item.image} alt="" fill priority={i < 4} sizes="(max-width: 520px) 92vw, (max-width: 1020px) 46vw, 300px" />
                <span className="gd-flyer-cover">
                  <small>{t("Daily tour", "Tour ghép hằng ngày", "데일리 투어")}</small>
                  <b data-auto-translate={item.autoName || undefined} data-translate-source={item.nameSource || undefined}>{item.name}</b>
                  <i>
                    {t("See the programme", "Xem lịch trình", "일정 보기")} <Icon name="arrow" />
                  </i>
                </span>
              </Link>
            )}
            <div className="gd-flyer-foot">
              <h3 data-auto-translate={item.autoName || undefined} data-translate-source={item.nameSource || undefined}>{item.name}</h3>
              <button type="button" className="gd-btn gd-flyer-book" onClick={() => setBook(item)}>
                {t("Book this tour", "Đặt tour", "예약하기")}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {view != null && items[view] && (
        <Viewer
          locale={locale}
          item={items[view]}
          count={readable.length > 1}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
          onClose={() => setView(null)}
          onBook={() => {
            setBook(items[view]);
            setView(null);
          }}
        />
      )}
      {book && <BookDialog key={book.id} locale={locale} item={book} zalo={zalo} whatsapp={whatsapp} onClose={() => setBook(null)} />}
    </>
  );
}

/** A native modal <dialog>: focus trap, Esc to close and the page behind made inert by the browser. */
function useModal(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  // the parent passes a new onClose every render: keep the latest in a ref so the dialog opens once and is not
  // closed and reopened (its queued "close" event would then shut the reopened dialog) on each render
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    // "close" is queued: one left over from a cleanup (dev re-runs effects) arrives after the dialog reopened
    const close = () => {
      if (!dialog.open) closeRef.current();
    };
    dialog.addEventListener("close", close);
    return () => {
      dialog.removeEventListener("close", close);
      html.style.overflow = before;
      if (dialog.open) dialog.close();
    };
  }, []);
  // a click on the backdrop (the dialog element itself, outside its content) closes it
  const onClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) ref.current?.close();
  };
  return { ref, onClick };
}

function Viewer({
  locale,
  item,
  count,
  onPrev,
  onNext,
  onClose,
  onBook,
}: {
  locale: Locale;
  item: FlyerItem;
  count: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onBook: () => void;
}) {
  const t = translator(locale);
  const { ref, onClick } = useModal(onClose);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [item.id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!count) return;
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, onPrev, onNext]);

  return (
    <dialog ref={ref} className="gd-viewer" onClick={onClick} aria-label={item.name}>
      <div className="gd-viewer-bar">
        <b>{item.name}</b>
        <a href={item.image} target="_blank" rel="noopener" className="gd-viewer-save">
          {t("Save image", "Lưu ảnh", "이미지 저장")}
        </a>
        <button type="button" className="gd-viewer-x" onClick={() => ref.current?.close()} aria-label={t("Close", "Đóng", "닫기")}>
          ×
        </button>
      </div>
      <div className="gd-viewer-scroll" ref={scroller}>
        {/* eslint-disable-next-line @next/next/no-img-element -- full-size flyer to read, sized by the viewer */}
        <img src={item.image} alt={`${item.name} — ${t("programme", "lịch trình", "일정표")}`} />
      </div>
      {count && (
        <>
          <button type="button" className="gd-viewer-nav is-prev" onClick={onPrev} aria-label={t("Previous tour", "Tour trước", "이전 투어")}>
            ‹
          </button>
          <button type="button" className="gd-viewer-nav is-next" onClick={onNext} aria-label={t("Next tour", "Tour tiếp theo", "다음 투어")}>
            ›
          </button>
        </>
      )}
      <div className="gd-viewer-foot">
        <button type="button" className="gd-btn" onClick={onBook}>
          {t("Book this tour", "Đặt tour này", "이 투어 예약")}
        </button>
      </div>
    </dialog>
  );
}

const initial: CallbackState = { status: "idle" };

function BookDialog({ locale, item, zalo, whatsapp, onClose }: { locale: Locale; item: FlyerItem; zalo: string; whatsapp: string; onClose: () => void }) {
  const t = translator(locale);
  const { ref, onClick } = useModal(onClose);
  const [state, action, pending] = useActionState(submitCallback, initial);
  const [name, setName] = useState("");
  const [tel, setTel] = useState("");
  const [bad, setBad] = useState<"name" | "phone" | null>(null);
  const done = state.status === "success";
  const serverError = state.status === "error" ? state.error : null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const problem = name.trim().length < 2 ? "name" : !phoneOk(tel) ? "phone" : null;
    if (problem) {
      event.preventDefault();
      setBad(problem);
    }
  }
  const error =
    bad === "name" || serverError === "name"
      ? t("Please enter your name.", "Anh/chị nhập giúp họ tên nhé.", "성함을 입력해 주세요.")
      : bad === "phone" || serverError === "phone"
        ? t("Please check the phone number.", "Số điện thoại chưa đúng, anh/chị kiểm tra lại giúp.", "전화번호를 확인해 주세요.")
        : serverError === "rate"
          ? t("Too many requests — please message us on Zalo / WhatsApp.", "Gửi hơi nhiều lần — anh/chị nhắn Zalo/WhatsApp giúp nhé.", "요청이 많습니다 — 메신저로 문의해 주세요.")
          : serverError
            ? t("Could not send, please try again.", "Chưa gửi được, anh/chị thử lại nhé.", "전송 실패, 다시 시도해 주세요.")
            : "";

  return (
    <dialog ref={ref} className="gd-book" onClick={onClick} aria-labelledby="gd-book-title">
      <button type="button" className="gd-book-x" onClick={() => ref.current?.close()} aria-label={t("Close", "Đóng", "닫기")}>
        ×
      </button>
      <p className="gd-book-kicker">{t("Join-in daily tour", "Đặt tour ghép", "조인 투어 예약")}</p>
      <h2 id="gd-book-title" data-auto-translate={item.autoName || undefined} data-translate-source={item.nameSource || undefined}>
        {item.name}
      </h2>
      {done ? (
        <div className="gd-book-done" role="status">
          <span aria-hidden="true">
            <Icon name="check" />
          </span>
          <b>{t(`Thank you${state.name ? `, ${state.name}` : ""}!`, `Cảm ơn ${state.name || "anh/chị"}!`, `감사합니다${state.name ? `, ${state.name}님` : ""}!`)}</b>
          <p>
            {t("We will call", "Chúng tôi sẽ gọi lại số", "곧")} <strong>{tel}</strong>{" "}
            {t("shortly to confirm your date and pick-up.", "trong thời gian sớm nhất để xác nhận ngày đi và điểm đón.", "번호로 연락드려 날짜와 픽업을 확정해 드릴게요.")}
          </p>
          <button type="button" className="gd-btn" onClick={() => ref.current?.close()}>
            {t("Done", "Xong", "확인")}
          </button>
        </div>
      ) : (
        <form action={action} onSubmit={onSubmit} noValidate className="gd-book-form">
          <p className="gd-book-lead">
            {t(
              "Leave your name and phone — we call you back to confirm the date, number of guests and pick-up.",
              "Để lại tên và số điện thoại — chúng tôi gọi lại xác nhận ngày đi, số khách và điểm đón.",
              "성함과 전화번호를 남겨 주시면 날짜, 인원, 픽업을 확인해 드려요.",
            )}
          </p>
          <label className={bad === "name" ? "is-bad" : ""}>
            <span>{t("Your name", "Họ tên", "성함")}</span>
            <input
              name="name"
              autoComplete="name"
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setBad(null);
              }}
              autoFocus
              aria-invalid={bad === "name" || undefined}
            />
          </label>
          <label className={bad === "phone" ? "is-bad" : ""}>
            <span>{t("Phone / WhatsApp", "Số điện thoại / Zalo", "전화번호 / WhatsApp")}</span>
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={30}
              value={tel}
              onChange={(e) => {
                setTel(e.target.value);
                setBad(null);
              }}
              aria-invalid={bad === "phone" || undefined}
            />
          </label>
          <input type="hidden" name="serviceId" value={item.id} />
          <input type="hidden" name="tour" value={item.name} />
          <input type="hidden" name="format" value="join" />
          <input type="hidden" name="lang" value={locale} />
          <div className="qc-hp" aria-hidden="true">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <p className="gd-book-error" role="alert">
            {error}
          </p>
          <button type="submit" className="gd-btn gd-book-send" disabled={pending}>
            {pending ? t("Sending…", "Đang gửi…", "보내는 중…") : t("Book now", "Đặt tour ngay", "예약하기")}
          </button>
          <div className="gd-book-chat">
            <span>{t("or message us", "hoặc nhắn tin", "또는 메시지")}</span>
            <a href={zalo} target="_blank" rel="noopener noreferrer" className="rc-zalo">
              <b aria-hidden="true">Z</b> Zalo
            </a>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rc-wa">
              <WhatsAppIcon /> WhatsApp
            </a>
          </div>
        </form>
      )}
    </dialog>
  );
}

function ZoomIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5M11 8v6M8 11h6" />
    </svg>
  );
}
