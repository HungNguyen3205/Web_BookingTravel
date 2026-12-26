"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MediaLibrary } from "@/components/admin/media-library";
import type { AssetView } from "@/lib/blog/types";
import { API, call, IMAGE_TYPES, isPhoto, messageOf, photoUrl, when } from "../client";
import { Icon } from "./icons";

export function Dialog({ title, onClose, children, wide, footer }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  // a layout effect: its clean-up runs while the dialog is still in the page, so the browser can give the keyboard back to where it was
  useLayoutEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`bs-dialog ${wide ? "is-wide" : ""}`}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="bs-dialog-in">
        <header>
          <h2>{title}</h2>
          <button type="button" className="bs-tool" aria-label="Đóng" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="bs-dialog-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </dialog>
  );
}

export type PhotoChoice = { files: File[]; assets: AssetView[]; layout: "single" | 2 | 3; replaceText: boolean };

/** Choose photos: from this device, from the website's library, or (own site only) from the admin photo library. */
export function PhotoDialog({ siteId, multiple, canImport, selectedText, where, onChoose, onClose }: { siteId: string; multiple: boolean; canImport: boolean; /** the text selected when the dialog opened */ selectedText: string; where: string; onChoose: (c: PhotoChoice) => void; onClose: () => void }) {
  const [tab, setTab] = useState<"device" | "library" | "admin">("device");
  const [list, setList] = useState<{ items: AssetView[]; total: number } | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<AssetView[]>([]);
  const [layout, setLayout] = useState<"single" | 2 | 3>("single");
  const [replaceText, setReplace] = useState(false);
  const [busy, setBusy] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const r = await call<{ items: AssetView[]; total: number }>("GET", `sites/${siteId}/media?q=${encodeURIComponent(q)}&page=${page}`);
      setList((old) => (page > 1 && old ? { ...r, items: [...old.items, ...r.items] } : r));
    } catch (e) {
      setError(messageOf(e));
    }
  }, [siteId, q, page]);
  useEffect(() => {
    if (tab !== "library") return;
    const t = setTimeout(() => void load(), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [tab, load, q]);

  const choose = (files: File[], assets: AssetView[]) => {
    if (files.length + assets.length) onChoose({ files: multiple ? files : files.slice(0, 1), assets: multiple ? assets : assets.slice(0, 1), layout, replaceText });
  };
  const files = (all: FileList | null) => {
    const good = [...(all ?? [])].filter(isPhoto);
    if (!good.length) return setError("Chỉ nhận ảnh JPG, PNG, WebP, AVIF hoặc GIF.");
    choose(good, []);
  };
  const toggle = (a: AssetView) => (multiple ? setPicked((p) => (p.some((x) => x.id === a.id) ? p.filter((x) => x.id !== a.id) : [...p, a])) : choose([], [a]));

  return (
    <Dialog
      title={multiple ? "Chèn ảnh" : "Chọn ảnh"}
      wide
      onClose={onClose}
      footer={
        tab === "library" && multiple ? (
          <button type="button" className="bs-btn" disabled={!picked.length} onClick={() => choose([], picked)}>
            {picked.length ? `Chèn ${picked.length} ảnh theo thứ tự đã chọn` : "Chọn ảnh ở trên"}
          </button>
        ) : undefined
      }
    >
      <p className="bs-note">{where}</p>
      <div className="bs-tabs" role="tablist">
        {(
          [
            ["device", "Tải từ máy"],
            ["library", "Thư viện của website"],
            ...(canImport ? [["admin", "Kho ảnh & video"] as const] : []),
          ] as const
        ).map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k as typeof tab)}>
            {label}
          </button>
        ))}
      </div>
      {multiple && (
        <div className="bs-options">
          <label>
            Khi chọn nhiều ảnh
            <select value={layout} onChange={(e) => setLayout(e.target.value === "single" ? "single" : (Number(e.target.value) as 2 | 3))}>
              <option value="single">Xếp lần lượt từng ảnh</option>
              <option value="2">Nhóm 2 cột</option>
              <option value="3">Nhóm 3 cột</option>
            </select>
          </label>
          {selectedText && (
            <label className="bs-check">
              <input type="checkbox" checked={replaceText} onChange={(e) => setReplace(e.target.checked)} />
              Thay đoạn chữ đang chọn bằng ảnh (bỏ chọn = giữ chữ, ảnh nằm ngay sau)
            </label>
          )}
        </div>
      )}
      {error && (
        <p className="bs-error" role="alert">
          {error}{" "}
          {tab === "library" && (
            <button type="button" className="bs-link" onClick={() => void load()}>
              Thử lại
            </button>
          )}
        </p>
      )}
      {tab === "device" && (
        <div
          className="bs-dropzone"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            files(e.dataTransfer.files);
          }}
        >
          <Icon name="photo" size={40} />
          <button type="button" className="bs-btn" onClick={() => input.current?.click()}>
            Chọn ảnh trên máy
          </button>
          <span>{multiple ? "Chọn được nhiều ảnh, thứ tự giữ nguyên. Tối đa 20 MB mỗi ảnh." : "Tối đa 20 MB."}</span>
          <input ref={input} type="file" accept={IMAGE_TYPES} multiple={multiple} hidden data-testid="photo-input" onChange={(e) => files(e.target.files)} />
        </div>
      )}
      {tab === "library" && (
        <>
          <input className="bs-input" type="search" placeholder="Tìm theo tên hoặc mô tả ảnh" aria-label="Tìm ảnh" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} />
          {!list && !error && <p className="bs-note">Đang tải thư viện…</p>}
          {list && !list.items.length && <p className="bs-note">{q ? "Không tìm thấy ảnh phù hợp." : "Thư viện chưa có ảnh. Hãy tải ảnh từ máy — ảnh sẽ được lưu ở đây."}</p>}
          <div className="bs-grid">
            {list?.items.map((a) => {
              const n = picked.findIndex((p) => p.id === a.id) + 1;
              return (
                <button key={a.id} type="button" className={n ? "is-picked" : ""} aria-pressed={!!n} title={a.alt || a.filename} onClick={() => toggle(a)}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- library thumbnail */}
                  <img src={photoUrl(a.id, "sm")} alt={a.alt || a.filename} loading="lazy" />
                  {n > 0 && <b>{n}</b>}
                </button>
              );
            })}
          </div>
          {list && list.items.length < list.total && (
            <button type="button" className="bs-btn bs-quiet" onClick={() => setPage((p) => p + 1)}>
              Xem thêm ảnh
            </button>
          )}
        </>
      )}
      {tab === "admin" && (
        <>
          {busy && <p className="bs-note">{busy}</p>}
          <MediaLibrary
            mode="pick"
            accept="image"
            multiple={multiple}
            onPick={async (paths) => {
              const got: AssetView[] = [];
              setBusy("Đang lấy ảnh…");
              try {
                // one after the other: the order chosen is the order inserted
                for (const p of paths) got.push(await call<AssetView>("POST", `sites/${siteId}/media/import`, { mediaId: /^\/media\/([^/]+)/.exec(p)?.[1] ?? "" }));
                choose([], got);
              } catch (e) {
                setError(messageOf(e));
              }
              setBusy("");
            }}
          />
        </>
      )}
    </Dialog>
  );
}

export function PreviewDialog({ id, onClose, src, title = "Xem trước", footer }: { id: string; onClose: () => void; src?: string; title?: string; footer?: ReactNode }) {
  const [phone, setPhone] = useState(false);
  return (
    <Dialog title={title} wide onClose={onClose} footer={footer}>
      <div className="bs-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={!phone} onClick={() => setPhone(false)}>
          Máy tính
        </button>
        <button type="button" role="tab" aria-selected={phone} onClick={() => setPhone(true)}>
          Điện thoại
        </button>
      </div>
      <iframe className={`bs-preview ${phone ? "is-phone" : ""}`} title={title} src={src ?? `${API}/articles/${id}/preview`} />
    </Dialog>
  );
}

type Rev = { id: string; version: number; kind: string; title: string; by: string | null; createdAt: string };
const kinds: Record<string, string> = { auto: "Tự lưu", manual: "Lưu nháp", submit: "Gửi duyệt", publish: "Xuất bản", restore: "Khôi phục", conflict: "Bản bị ghi đè" };
export function HistoryDialog({ id, canRestore, onRestore, onClose }: { id: string; canRestore: boolean; onRestore: (revisionId: string) => Promise<void>; onClose: () => void }) {
  const [list, setList] = useState<Rev[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Rev | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    call<{ items: Rev[] }>("GET", `articles/${id}/revisions`).then(
      (r) => setList(r.items),
      (e) => setError(messageOf(e)),
    );
  }, [id]);
  return (
    <Dialog title="Lịch sử phiên bản" wide onClose={onClose}>
      {error && (
        <p className="bs-error" role="alert">
          {error}
        </p>
      )}
      {!list && !error && <p className="bs-note">Đang tải…</p>}
      <div className="bs-history">
        <ul>
          {list?.map((r) => (
            <li key={r.id}>
              <button type="button" aria-pressed={open?.id === r.id} onClick={() => setOpen(r)}>
                <b>{kinds[r.kind] ?? r.kind}</b>
                <span>{when(r.createdAt)}</span>
                <small>{r.by ?? "API hoặc hệ thống"}</small>
              </button>
            </li>
          ))}
          {list && !list.length && <li className="bs-note">Chưa có phiên bản nào.</li>}
        </ul>
        {open ? (
          <div>
            <iframe className="bs-preview" title={`Phiên bản ${when(open.createdAt)}`} src={`${API}/articles/${id}/revisions/${open.id}`} />
            {canRestore && (
              <button
                type="button"
                className="bs-btn"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onRestore(open.id);
                  } catch (e) {
                    setError(messageOf(e));
                    setBusy(false);
                  }
                }}
              >
                Khôi phục bản này vào bản nháp
              </button>
            )}
          </div>
        ) : (
          <p className="bs-note">Chọn một phiên bản để xem. Khôi phục không làm mất bản hiện tại: bản hiện tại cũng nằm trong lịch sử.</p>
        )}
      </div>
    </Dialog>
  );
}
