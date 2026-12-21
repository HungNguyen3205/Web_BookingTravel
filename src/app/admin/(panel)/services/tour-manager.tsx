"use client";

import { imgPath } from "@/lib/media-url";
import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import type { TourBoardRow } from "@/lib/admin/bookings";
import { money } from "@/lib/admin/labels";
import { removeService, setServiceFlag } from "./actions";

export type TourRow = TourBoardRow & { photo: string };
type Filter = "all" | "live" | "featured" | "join" | "hidden";
type Patch = { id: string; featured?: boolean; joinTour?: boolean; active?: boolean; gone?: boolean };

const fold = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

/** The tour board: search, filter and one-click switches (Best selling, show/hide), edit and delete. */
export function TourManager({ rows }: { rows: TourRow[] }) {
  const [list, apply] = useOptimistic(rows, (state, p: Patch) =>
    p.gone ? state.filter((r) => r.id !== p.id) : state.map((r) => (r.id === p.id ? { ...r, ...p } : r)),
  );
  const [, startTransition] = useTransition();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const counts = {
    all: list.length,
    live: list.filter((r) => r.active).length,
    featured: list.filter((r) => r.featured).length,
    join: list.filter((r) => r.joinTour).length,
    hidden: list.filter((r) => !r.active).length,
  };
  const shown = useMemo(() => {
    const q = fold(query.trim());
    return list.filter((r) => {
      if (filter === "live" && !r.active) return false;
      if (filter === "featured" && !r.featured) return false;
      if (filter === "join" && !r.joinTour) return false;
      if (filter === "hidden" && r.active) return false;
      return !q || fold(`${r.name} ${r.nameEn} ${r.id} ${r.duration ?? ""}`).includes(q);
    });
  }, [list, filter, query]);

  function flip(row: TourRow, flag: "featured" | "joinTour" | "active") {
    const value = !row[flag];
    setNotice(null);
    setBusy(row.id + flag);
    startTransition(async () => {
      apply({ id: row.id, [flag]: value });
      const res = await setServiceFlag(row.id, flag, value);
      setBusy(null);
      if (!res.ok) setNotice({ tone: "bad", text: res.message ?? "Không lưu được, vui lòng thử lại." });
      else
        setNotice({
          tone: "ok",
          text:
            flag === "featured"
              ? value
                ? `Đã đưa “${row.name}” vào Best selling trên trang chủ.`
                : `Đã bỏ “${row.name}” khỏi Best selling.`
              : flag === "joinTour"
                ? value
                  ? `“${row.name}” đã có trên trang Tour ghép của website.`
                  : `Đã bỏ “${row.name}” khỏi mục Tour ghép.`
                : value
                  ? `“${row.name}” đã hiển thị lại trên website.`
                  : `Đã ẩn “${row.name}” khỏi website.`,
        });
    });
  }

  function remove(row: TourRow) {
    setConfirm(null);
    setNotice(null);
    setBusy(row.id + "delete");
    startTransition(async () => {
      apply({ id: row.id, gone: true });
      const res = await removeService(row.id);
      setBusy(null);
      setNotice(res.ok ? { tone: "ok", text: `Đã xóa “${row.name}”.` } : { tone: "bad", text: res.message ?? "Không xóa được." });
    });
  }

  const tabs: [Filter, string][] = [
    ["all", "Tất cả"],
    ["live", "Đang hiển thị"],
    ["featured", "Best selling"],
    ["join", "Tour ghép"],
    ["hidden", "Đang ẩn"],
  ];

  return (
    <div className="tm">
      <div className="tm-stats">
        {[
          ["Tổng số tour", counts.all, ""],
          ["Đang hiển thị", counts.live, "is-green"],
          ["Best selling", counts.featured, "is-gold"],
          ["Yêu cầu chờ xử lý", list.reduce((n, r) => n + r.waiting, 0), "is-red"],
        ].map(([label, value, tone]) => (
          <div key={label} className={`tm-stat ${tone}`}>
            <b>{value}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="tm-bar">
        <label className="tm-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo tên tour, mã…" aria-label="Tìm tour" />
        </label>
        <div className="tm-tabs" role="tablist" aria-label="Lọc tour">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}>
              {label} <small>{counts[id]}</small>
            </button>
          ))}
        </div>
        <Link href="/admin/services/new" className="tm-new">
          + Tạo tour mới
        </Link>
      </div>

      <p className="tm-hint">
        ★ <b>Best selling</b>: tour được đưa lên mục nổi bật ở trang chủ. 👥 <b>Tour ghép</b>: bật nếu tour có chạy ghép khách lẻ hằng ngày — tour sẽ hiện trên trang Tour ghép (trang tour thường vẫn là xe riêng + HDV). 👁 <b>Hiển thị</b>: tắt để ẩn tour khỏi website mà vẫn giữ dữ liệu.
      </p>

      {notice && (
        <p className={`tm-notice ${notice.tone === "ok" ? "is-ok" : "is-bad"}`} role="status">
          {notice.text}
          <button type="button" onClick={() => setNotice(null)} aria-label="Đóng">
            ×
          </button>
        </p>
      )}

      {shown.length === 0 ? (
        <div className="tm-empty">
          {query ? `Không tìm thấy tour nào khớp “${query}”.` : "Chưa có tour nào trong mục này."}
          <Link href="/admin/services/new">+ Tạo tour mới</Link>
        </div>
      ) : (
        <div className="tm-grid">
          {shown.map((t, i) => (
            <article key={t.id} className={`tm-card adm-rise${t.active ? "" : " is-off"}`} style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
              <div className="tm-photo">
                {/* eslint-disable-next-line @next/next/no-img-element -- small local photo */}
                <img src={imgPath(t.photo)} alt="" loading="lazy" />
                <button
                  type="button"
                  className={`tm-star${t.featured ? " is-on" : ""}`}
                  onClick={() => flip(t, "featured")}
                  disabled={t.type !== "tour" || busy === t.id + "featured"}
                  aria-pressed={t.featured}
                  title={t.type !== "tour" ? "Chỉ tour mới đặt nổi bật" : t.featured ? "Bỏ khỏi Best selling" : "Đặt làm Best selling"}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
                  </svg>
                  {t.featured ? "Best selling" : "Đặt nổi bật"}
                </button>
                {t.waiting > 0 && <span className="tm-new-pill">{t.waiting} yêu cầu mới</span>}
                <span className="tm-type">{t.type === "tour" ? "Tour" : "Xe / đưa đón"}</span>
              </div>

              <div className="tm-body">
                <h3>
                  <Link href={`/admin/services/${t.id}`}>{t.name}</Link>
                </h3>
                <p className="tm-meta">
                  <code>{t.id}</code>
                  {t.duration ? <span>{t.duration}</span> : null}
                  <span className="tm-price">{t.price != null && t.price > 0 ? money(t.price) : "Liên hệ"}</span>
                </p>
                <dl className="tm-nums">
                  <div>
                    <dt>Lượt đăng ký</dt>
                    <dd>{t.registrations}</dd>
                  </div>
                  <div>
                    <dt>Khách</dt>
                    <dd>{t.guests}</dd>
                  </div>
                  <div>
                    <dt>Sắp đi</dt>
                    <dd>{t.upcoming}</dd>
                  </div>
                </dl>

                <div className="tm-actions">
                  <button
                    type="button"
                    className={`tm-switch${t.active ? " is-on" : ""}`}
                    role="switch"
                    aria-checked={t.active}
                    onClick={() => flip(t, "active")}
                    disabled={busy === t.id + "active"}
                  >
                    <i aria-hidden="true" />
                    {t.active ? "Hiển thị" : "Đang ẩn"}
                  </button>
                  {t.type === "tour" && (
                    <button
                      type="button"
                      className={`tm-switch${t.joinTour ? " is-on" : ""}`}
                      role="switch"
                      aria-checked={t.joinTour}
                      onClick={() => flip(t, "joinTour")}
                      disabled={busy === t.id + "joinTour"}
                      title="Khách có thể chọn đi tour ghép (ghép khách lẻ, khởi hành hằng ngày)"
                    >
                      <i aria-hidden="true" />
                      Tour ghép
                    </button>
                  )}
                  <Link href={`/admin/services/${t.id}`} className="tm-btn is-primary">
                    Sửa
                  </Link>
                  <Link href={`/admin/bookings?service=${t.id}`} className="tm-btn">
                    Khách
                  </Link>
                  <button type="button" className="tm-btn is-danger" onClick={() => setConfirm(t.id)} aria-label={`Xóa ${t.name}`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                    </svg>
                  </button>
                </div>
              </div>

              {confirm === t.id && (
                <div className="tm-confirm" role="alertdialog" aria-label={`Xóa ${t.name}?`}>
                  <b>Xóa tour này?</b>
                  <p>
                    “{t.name}” và lịch trình của nó sẽ bị xóa vĩnh viễn.
                    {t.registrations > 0 ? " Tour đã có khách đăng ký nên hệ thống sẽ không cho xóa — hãy ẩn thay thế." : ""}
                  </p>
                  <div>
                    <button type="button" className="tm-btn" onClick={() => setConfirm(null)} autoFocus>
                      Hủy
                    </button>
                    <button type="button" className="tm-btn is-danger-solid" onClick={() => remove(t)}>
                      Xóa vĩnh viễn
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
