"use client";

import { imgPath } from "@/lib/media-url";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { translator, type Locale } from "@/lib/i18n";
import { href } from "@/lib/market";
import { matches, type SearchItem, type SearchKind } from "@/lib/search";

const PLACEHOLDERS: Record<Locale, readonly string[]> = {
  vi: ["Tìm tour, điểm đến… VD: Hội An", "Thử gõ: Bà Nà, Cầu Vàng", "Thử gõ: Huế, đèo Hải Vân", "Thử gõ: hướng dẫn viên"],
  en: ["Search tours & places… e.g. Hoi An", "Try: Ba Na, Golden Bridge", "Try: Hue, Hai Van Pass", "Try: driver-guide"],
  ko: ["투어 · 여행지 검색… 예: 호이안", "예시: 바나힐, 골든브릿지", "예시: 후에, 하이반 고개", "예시: 가이드"],
};
const LIMIT: Record<SearchKind, number> = { place: 3, tour: 4, service: 2 };

/**
 * Hero search: type a place, tour or service and pick from live suggestions (accent-insensitive), or press Enter to
 * open /tours filtered by the words. Arrow keys move through the suggestions, Escape closes them.
 */
export function HeroSearch({ locale, items }: { locale: Locale; items: SearchItem[] }) {
  const t = translator(locale);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const [hint, setHint] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const hints = PLACEHOLDERS[locale];

  useEffect(() => {
    if (open || q) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setHint((i) => (i + 1) % hints.length), 3800);
    return () => window.clearInterval(timer);
  }, [open, q, hints.length]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  // empty box: popular places + the first tours; otherwise the best matches of each kind
  const results = useMemo(() => {
    const pick = (kind: SearchKind, n: number) => items.filter((i) => i.kind === kind && matches(i.text, q)).slice(0, n);
    return q.trim() ? [...pick("place", LIMIT.place), ...pick("tour", LIMIT.tour), ...pick("service", LIMIT.service)] : [...pick("place", 6), ...pick("tour", 3)];
  }, [items, q]);

  const tours = href(locale, "tours");
  const searchAll = () => router.push(q.trim() ? `${tours}?q=${encodeURIComponent(q.trim())}` : tours);
  const go = (item: SearchItem) => {
    setOpen(false);
    router.push(item.href);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const n = results.length;
      if (n) setHi((h) => (e.key === "ArrowDown" ? (h + 1) % n : (h - 1 + n) % n));
    } else if (e.key === "Escape") {
      setOpen(false);
      setHi(-1);
    } else if (e.key === "Enter" && open && hi >= 0 && results[hi]) {
      e.preventDefault();
      go(results[hi]);
    }
  };

  const label: Record<SearchKind, string> = {
    place: t("Destinations", "Điểm đến", "여행지"),
    tour: t("Private tours", "Tour riêng", "프라이빗 투어"),
    service: t("Services", "Dịch vụ", "서비스"),
  };
  const places = items.filter((i) => i.kind === "place").slice(0, 4);

  return (
    <div className={`planner-prompt-wrap hs${open ? " is-open" : ""}`} ref={root}>
      <form
        role="search"
        className={`planner-prompt${open ? " is-focused" : ""}`}
        action={tours}
        onSubmit={(e) => {
          e.preventDefault();
          searchAll();
        }}
      >
        <span className="prompt-avatar hs-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
        </span>
        <label htmlFor={`${id}-q`}>
          <span>{t("Search tours, places & services", "Tìm tour, điểm đến & dịch vụ", "투어 · 여행지 · 서비스 검색")}</span>
          <input
            id={`${id}-q`}
            name="q"
            type="search"
            value={q}
            maxLength={120}
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={open && hi >= 0 ? `${id}-${hi}` : undefined}
            onFocus={() => setOpen(true)}
            onKeyDown={onKey}
            onChange={(e) => {
              setQ(e.target.value);
              setHi(-1);
              setOpen(true);
            }}
            placeholder={hints[hint]}
          />
        </label>
        {q ? (
          <button type="button" className="prompt-clear" aria-label={t("Clear", "Xóa", "지우기")} onClick={() => setQ("")}>
            ×
          </button>
        ) : null}
        <button type="submit" className="prompt-submit hs-go" aria-label={t("Search", "Tìm kiếm", "검색")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
          <span>{t("Search", "Tìm", "검색")}</span>
        </button>
      </form>

      {open && (
        <div className="hs-panel">
          {results.length ? (
            <ul className="hs-list" role="listbox" id={`${id}-list`} aria-label={t("Suggestions", "Gợi ý", "추천")}>
              {results.map((item, i) => (
                <li key={item.href} role="presentation">
                  {(i === 0 || results[i - 1].kind !== item.kind) && <p className="hs-group">{q.trim() ? label[item.kind] : item.kind === "place" ? t("Popular destinations", "Điểm đến được yêu thích", "인기 여행지") : t("Best selling", "Tour bán chạy", "인기 투어")}</p>}
                  <Link
                    href={item.href}
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={i === hi}
                    className={`hs-item is-${item.kind}${i === hi ? " is-hi" : ""}`}
                    onPointerEnter={() => setHi(i)}
                    onClick={() => setOpen(false)}
                  >
                    <span className="hs-thumb">{item.image ? <Image src={imgPath(item.image)} alt="" width={48} height={48} /> : <i>✦</i>}</span>
                    <span className="hs-text">
                      <b>{item.title}</b>
                      <small>{item.sub}</small>
                    </span>
                    <span className="hs-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hs-empty">
              {t(`No match for “${q}” — we can still plan it for you.`, `Chưa có kết quả cho “${q}” — anh Lâm vẫn có thể thiết kế riêng.`, `“${q}” 검색 결과가 없어요. 맞춤으로 계획해 드릴 수 있어요.`)}{" "}
              <Link href={href(locale, "consult")}>{t("Ask for a custom trip →", "Nhờ tư vấn lịch riêng →", "맞춤 상담 받기 →")}</Link>
            </p>
          )}
          {q.trim() && (
            <button type="button" className="hs-all" onClick={searchAll}>
              {t(`See all tours for “${q.trim()}”`, `Xem tất cả tour cho “${q.trim()}”`, `“${q.trim()}” 전체 투어 보기`)} →
            </button>
          )}
        </div>
      )}

      <div className="prompt-chips" role="group" aria-label={t("Popular destinations", "Điểm đến phổ biến", "인기 여행지")}>
        {places.map((p) => (
          <Link key={p.href} className="prompt-chip" href={p.href}>
            <span aria-hidden="true">✦</span> {p.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
