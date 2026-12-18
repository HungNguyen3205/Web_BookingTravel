"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { LibraryItem, LibraryKind } from "@/lib/admin/library";
import { normalizeTags } from "@/lib/library-tags";
import { fullSizeSrc, ImageEditor, uploadEdited } from "./image-editor";
import { Alert, Button, Input } from "./ui";

/**
 * Admin → Kho ảnh & video, and the "Chọn từ kho" picker of every photo / video field.
 *  - filter: all / photos / videos, by tag (click several to narrow down), by name
 *  - upload from the computer (many files, or drop them on the grid), with tags for the new files
 *  - tag, rename and delete — one by one, or many at once after ticking them
 * mode "pick": clicking a card picks it (or ticks it when `multiple`); items of the other kind are greyed out.
 */
const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/avif";
const VIDEO_TYPES = "video/mp4,video/webm";
const keyOf = (i: { kind: LibraryKind; id: string }) => `${i.kind}:${i.id}`;
const sizeLabel = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);

async function api(method: "PATCH" | "DELETE", body: unknown) {
  const res = await fetch("/api/admin/library", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { res, json };
}

export function MediaLibrary({
  mode = "manage",
  accept,
  multiple = false,
  onPick,
  uploadLabel,
}: {
  mode?: "manage" | "pick";
  /** pick mode: the kind the field takes; the other kind is shown but cannot be picked */
  accept?: LibraryKind;
  multiple?: boolean;
  onPick?: (paths: string[]) => void;
  /** file name for uploads made from a form, e.g. the tour name (image SEO) */
  uploadLabel?: string;
}) {
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [kind, setKind] = useState<"all" | LibraryKind>(accept ?? "all");
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [uploadTags, setUploadTags] = useState<string[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<LibraryItem | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/library", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Không tải được kho ảnh.");
      setItems(json.items);
      setLoadError(null);
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load of the list from the API
    load();
  }, [load]);

  const all = useMemo(() => items ?? [], [items]);
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of all) if (kind === "all" || i.kind === kind) for (const t of i.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "vi"));
  }, [all, kind]);
  /** every tag, most used first: the order of the quick-pick chips */
  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of all) for (const t of i.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "vi")).map(([t]) => t);
  }, [all]);
  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("vi");
    return all.filter(
      (i) =>
        (kind === "all" || i.kind === kind) &&
        tagFilter.every((t) => i.tags.includes(t)) &&
        (!q || i.name.toLocaleLowerCase("vi").includes(q) || i.tags.some((t) => t.includes(q))),
    );
  }, [all, kind, tagFilter, query]);
  const counts = {
    all: all.length,
    image: all.filter((i) => i.kind === "image").length,
    video: all.filter((i) => i.kind === "video").length,
  };
  const pickable = (i: LibraryItem) => mode === "manage" || !accept || i.kind === accept;
  const chosen = all.filter((i) => selected.has(keyOf(i)));
  /** place of the open item in the filtered grid, for "Lưu & sang ảnh tiếp" */
  const editIndex = editing ? shown.findIndex((i) => keyOf(i) === keyOf(editing)) : -1;
  const selectable = shown.filter(pickable);

  function toggleSelect(i: LibraryItem) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(keyOf(i))) next.delete(keyOf(i));
      else next.add(keyOf(i));
      return next;
    });
  }
  function clickCard(i: LibraryItem) {
    if (mode === "manage") return setEditing(i);
    if (!pickable(i)) return;
    if (multiple) toggleSelect(i);
    else onPick?.([i.path]);
  }

  async function upload(files: File[]) {
    const accepted = files.filter((f) => (f.type.startsWith("video/") ? mode === "manage" || accept !== "image" : f.type.startsWith("image/") && accept !== "video"));
    const skipped = files.length - accepted.length;
    if (!accepted.length) {
      if (skipped)
        setMsg({
          ok: false,
          text: accept === "video" ? "Ô này chỉ nhận video." : "Ô này chỉ nhận ảnh.",
        });
      return;
    }
    setMsg(null);
    const added: string[] = [];
    const failed: string[] = [];
    for (const [n, f] of accepted.entries()) {
      setProgress(`Đang tải ${n + 1} / ${accepted.length}…`);
      const data = new FormData();
      data.set("kind", f.type.startsWith("video/") ? "video" : "image");
      data.set("file", f);
      data.set("tags", uploadTags.join(","));
      if (uploadLabel) data.set("label", uploadLabel);
      try {
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: data,
        });
        const json = await res.json().catch(() => ({
          error: res.status === 413 ? "File quá lớn so với giới hạn của máy chủ." : "Lỗi máy chủ.",
        }));
        if (!res.ok) throw new Error(json.error ?? "không tải được");
        added.push(`${json.kind}:${json.id}`);
      } catch (e) {
        failed.push(`${f.name}: ${(e as Error).message}`);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
    setProgress("Đang cập nhật kho…");
    await load();
    setProgress(null);
    setFresh(new Set(added));
    setTagFilter([]);
    setQuery("");
    if (mode === "pick" && multiple) setSelected((prev) => new Set([...prev, ...added]));
    const parts = [
      added.length ? `Đã thêm ${added.length} mục vào kho${uploadTags.length ? ` với thẻ: ${uploadTags.join(", ")}` : ""}.` : "",
      skipped ? `Bỏ qua ${skipped} file không đúng loại.` : "",
      ...failed,
    ];
    setMsg({
      ok: !failed.length && !skipped,
      text: parts.filter(Boolean).join(" "),
    });
  }

  async function bulkTags(add: string[], remove: string[]) {
    if (!chosen.length || (!add.length && !remove.length)) return;
    const { res, json } = await api("PATCH", {
      items: chosen.map(({ kind, id }) => ({ kind, id })),
      addTags: add,
      removeTags: remove,
    });
    if (!res.ok) return setMsg({ ok: false, text: json.error ?? "Không gắn được thẻ." });
    await load();
    setMsg({
      ok: true,
      text: add.length ? `Đã gắn “${add.join(", ")}” cho ${chosen.length} mục.` : `Đã bỏ thẻ “${remove.join(", ")}” khỏi ${chosen.length} mục.`,
    });
  }

  /** Deleting something the website still shows asks a second time, naming where it is used. */
  async function remove(targets: LibraryItem[]) {
    if (!targets.length) return false;
    const what = targets.length === 1 ? `“${targets[0].name}”` : `${targets.length} mục đã chọn`;
    if (!confirm(`Xoá vĩnh viễn ${what} khỏi kho?`)) return false;
    const refs = targets.map(({ kind, id }) => ({ kind, id }));
    let { res, json } = await api("DELETE", { items: refs });
    if (res.status === 409) {
      const lines = (json.inUse as { id: string; places: string[] }[]).map((u) => {
        const item = targets.find((t) => t.id === u.id);
        return `• ${item?.name ?? u.id}: ${u.places.slice(0, 4).join("; ")}${u.places.length > 4 ? "…" : ""}`;
      });
      if (!confirm(`Website vẫn đang dùng:\n${lines.join("\n")}\n\nXoá thì các chỗ này sẽ mất ảnh / video. Vẫn xoá?`)) return false;
      ({ res, json } = await api("DELETE", { items: refs, force: true }));
    }
    if (!res.ok) {
      setMsg({ ok: false, text: json.error ?? "Không xoá được." });
      return false;
    }
    setSelected(new Set());
    await load();
    setMsg({ ok: true, text: `Đã xoá ${json.deleted} mục.` });
    return true;
  }

  return (
    <div
      className="relative flex flex-col gap-4"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        upload([...e.dataTransfer.files]);
      }}
    >
      {/* upload */}
      <div className="grid gap-4 rounded-2xl border border-dashed border-line bg-ivory/50 p-4 sm:p-5 lg:grid-cols-[minmax(240px,0.8fr)_minmax(0,1.2fr)] lg:items-stretch">
        <input
          ref={fileInput}
          type="file"
          multiple
          className="hidden"
          accept={accept === "image" ? IMAGE_TYPES : accept === "video" && mode === "pick" ? VIDEO_TYPES : `${IMAGE_TYPES},${VIDEO_TYPES}`}
          onChange={(e) => upload([...(e.target.files ?? [])])}
        />
        <div className="flex flex-col justify-center gap-3 rounded-xl border border-line bg-white/80 p-4 sm:p-5">
          <Button type="button" className="w-full justify-center sm:w-fit" disabled={!!progress} onClick={() => fileInput.current?.click()}>
            {progress ?? "⬆ Tải lên từ máy"}
          </Button>
          <p className="text-xs leading-relaxed text-muted">
            Chọn nhiều file một lúc, hoặc kéo thả vào đây. Ảnh JPG / PNG / WebP tối đa 25 MB (tự nén)
            {accept !== "image" ? "; video MP4 / WebM tối đa 60 MB" : ""}.
          </p>
        </div>
        <div className="min-w-0 rounded-xl border border-line bg-white/60 p-4 sm:p-5">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted">Gắn thẻ cho file tải lên</span>
          <TagInput value={uploadTags} onChange={setUploadTags} suggestions={allTags} placeholder="vd: hội an, biển, khách — Enter để thêm" />
        </div>
      </div>
      {msg && <Alert tone={msg.ok ? "green" : "amber"}>{msg.text}</Alert>}

      {/* filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-line bg-white p-1" role="tablist" aria-label="Loại">
          {(
            [
              ["all", "Tất cả"],
              ["image", "Ảnh"],
              ["video", "Video"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => {
                setKind(k);
                setTagFilter([]);
              }}
              className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${kind === k ? "bg-night font-medium text-white" : "text-muted hover:text-ink"}`}
            >
              {label} <span className="opacity-60">{counts[k]}</span>
            </button>
          ))}
        </div>
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo tên hoặc thẻ…" className="max-w-xs" aria-label="Tìm" />
        <span className="text-sm text-muted">{items ? `${shown.length} mục` : ""}</span>
        {(mode === "manage" || multiple) && selectable.length > 0 && (
          <button
            type="button"
            onClick={() => setSelected((prev) => new Set([...prev, ...selectable.map(keyOf)]))}
            className="text-sm text-muted underline hover:text-ink"
            title="Chọn hết rồi gắn thẻ cho cả loạt"
          >
            Chọn tất cả {selectable.length} mục đang hiện
          </button>
        )}
      </div>
      {tagCounts.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium uppercase tracking-wider text-muted">Thẻ:</span>
          {tagCounts.map(([t, n]) => {
            const on = tagFilter.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => setTagFilter(on ? tagFilter.filter((x) => x !== t) : [...tagFilter, t])}
                className={`rounded-full px-2.5 py-1 text-xs ring-1 ring-inset transition-colors ${on ? "bg-gold-light font-medium text-night ring-gold" : "bg-white text-ink ring-line hover:ring-gold"}`}
              >
                #{t} <span className="opacity-60">{n}</span>
              </button>
            );
          })}
          {tagFilter.length > 0 && (
            <button type="button" onClick={() => setTagFilter([])} className="px-2 text-xs text-muted underline hover:text-ink">
              Bỏ lọc thẻ
            </button>
          )}
        </div>
      )}

      {/* bulk actions */}
      {chosen.length > 0 && (
        <BulkBar
          count={chosen.length}
          suggestions={allTags}
          onAdd={(t) => bulkTags(t, [])}
          onRemove={(t) => bulkTags([], t)}
          onDelete={mode === "manage" ? () => remove(chosen) : undefined}
          onClear={() => setSelected(new Set())}
          pick={mode === "pick" && multiple ? () => onPick?.(chosen.filter(pickable).map((i) => i.path)) : undefined}
        />
      )}

      {/* grid */}
      {loadError ? (
        <Alert>{loadError}</Alert>
      ) : !items ? (
        <p className="py-16 text-center text-sm text-muted">Đang mở kho…</p>
      ) : shown.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">{all.length ? "Không có mục nào khớp bộ lọc." : "Kho còn trống — tải ảnh hoặc video đầu tiên lên."}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {shown.map((i) => (
            <Tile
              key={keyOf(i)}
              item={i}
              disabled={!pickable(i)}
              selected={selected.has(keyOf(i))}
              fresh={fresh.has(keyOf(i))}
              selectable={mode === "manage" || multiple}
              onClick={() => clickCard(i)}
              onToggle={() => toggleSelect(i)}
              onEdit={() => setEditing(i)}
              onTag={(t) => setTagFilter(tagFilter.includes(t) ? tagFilter : [...tagFilter, t])}
            />
          ))}
        </ul>
      )}

      {dragging && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl border-2 border-dashed border-gold bg-white/80 text-lg font-medium text-ink">
          Thả file vào đây để tải lên kho
        </div>
      )}
      {editing && (
        <Detail
          key={keyOf(editing)}
          item={all.find((x) => keyOf(x) === keyOf(editing)) ?? editing}
          position={editIndex >= 0 ? `${editIndex + 1} / ${shown.length}` : undefined}
          onPrev={editIndex > 0 ? () => setEditing(shown[editIndex - 1]) : undefined}
          onNext={editIndex >= 0 && editIndex < shown.length - 1 ? () => setEditing(shown[editIndex + 1]) : undefined}
          suggestions={allTags}
          onClose={() => setEditing(null)}
          onSaved={async (text) => {
            await load();
            setMsg({ ok: true, text });
          }}
          onDelete={async () => {
            if (await remove([editing])) setEditing(null);
          }}
          onCropped={async (id) => {
            setEditing(null);
            await load();
            setTagFilter([]);
            setQuery("");
            setFresh(new Set([`image:${id}`]));
            setMsg({ ok: true, text: "Đã lưu ảnh đã cắt thành một ảnh mới trong kho (ảnh gốc vẫn giữ nguyên)." });
          }}
          onPick={mode === "pick" && pickable(editing) ? () => (multiple ? (toggleSelect(editing), setEditing(null)) : onPick?.([editing.path])) : undefined}
        />
      )}
    </div>
  );
}

function Tile({
  item,
  disabled,
  selected,
  fresh,
  selectable,
  onClick,
  onToggle,
  onEdit,
  onTag,
}: {
  item: LibraryItem;
  disabled: boolean;
  selected: boolean;
  fresh: boolean;
  selectable: boolean;
  onClick: () => void;
  onToggle: () => void;
  onEdit: () => void;
  onTag: (tag: string) => void;
}) {
  return (
    <li
      className={`group relative overflow-hidden rounded-xl border bg-white transition ${selected ? "border-gold ring-2 ring-gold/60" : "border-line"} ${disabled ? "opacity-40" : ""}`}
    >
      <button type="button" onClick={onClick} disabled={disabled} className="block w-full text-left disabled:cursor-not-allowed" title={item.name}>
        <Preview item={item} className="aspect-square w-full object-cover" />
      </button>
      {selectable && !disabled && (
        <label className="absolute left-2 top-2 grid h-7 w-7 cursor-pointer place-items-center rounded-lg bg-white/90 shadow" title="Chọn">
          <input type="checkbox" checked={selected} onChange={onToggle} className="h-4 w-4 accent-[#0b1e3a]" aria-label={`Chọn ${item.name}`} />
        </label>
      )}
      <button
        type="button"
        onClick={onEdit}
        className="absolute right-2 top-2 rounded-lg bg-white/90 px-2 py-1 text-xs font-medium text-ink shadow opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
      >
        ✎ Sửa
      </button>
      <span className="pointer-events-none absolute left-2 top-11 flex flex-col gap-1">
        {item.kind === "video" && <span className="rounded bg-night/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">▶ VIDEO</span>}
        {fresh && <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">MỚI</span>}
      </span>
      <div className="flex flex-col gap-1 px-2 py-1.5">
        <span className="truncate text-xs text-ink">{item.name}</span>
        <span className="flex min-h-5 flex-wrap gap-1">
          {item.tags.slice(0, 3).map((t) => (
            <button key={t} type="button" onClick={() => onTag(t)} className="rounded-full bg-ivory px-1.5 text-[11px] text-muted hover:text-ink">
              #{t}
            </button>
          ))}
          {item.tags.length > 3 && <span className="text-[11px] text-muted">+{item.tags.length - 3}</span>}
        </span>
      </div>
    </li>
  );
}

function Preview({ item, className, controls = false }: { item: LibraryItem; className?: string; controls?: boolean }) {
  return item.kind === "video" ? (
    // #t=0.5: show a frame from the clip instead of a black first frame
    <video src={controls ? item.path : `${item.path}#t=0.5`} className={`${className} bg-night`} muted playsInline preload="metadata" controls={controls} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of a database photo
    <img src={controls ? item.path : item.thumb} alt={item.name} loading="lazy" className={`${className} bg-ivory`} />
  );
}

/** tags added during this visit, newest first: tagging photo after photo usually repeats them */
let recentTags: string[] = [];
const remember = (tags: string[]) => {
  recentTags = [...tags, ...recentTags.filter((t) => !tags.includes(t))].slice(0, 12);
};
/** "Hội An" and "hoi an" match the same tag */
const fold = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();

/**
 * Chips + a text box, with one-click suggestions underneath: tags just used, then the most used ones;
 * typing narrows them (accents optional). Enter or comma adds what was typed, Tab takes the first
 * suggestion, Backspace on an empty box drops the last chip.
 */
export function TagInput({
  value,
  onChange,
  suggestions = [],
  placeholder,
  max = 12,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  /** most used first */
  suggestions?: string[];
  placeholder?: string;
  /** how many suggestion chips to show */
  max?: number;
}) {
  const [text, setText] = useState("");
  const add = (raw: string | string[]) => {
    const tags = normalizeTags(raw);
    if (tags.length) {
      onChange(normalizeTags([...value, ...tags]));
      remember(tags);
    }
    setText("");
  };
  const q = fold(text.trim());
  const pool = [...recentTags, ...suggestions.filter((t) => !recentTags.includes(t))];
  const hints = pool.filter((t) => !value.includes(t) && (!q || fold(t).includes(q))).slice(0, max);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white px-2 py-1.5 focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/30">
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-ivory px-2 py-0.5 text-xs text-ink">
            #{t}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} className="text-muted hover:text-rose-700" aria-label={`Bỏ thẻ ${t}`}>
              ✕
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => (/[,;]/.test(e.target.value) ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // plain Enter adds the typed tag; Ctrl+Enter adds it too, then the dialog saves
              if (!e.ctrlKey && !e.metaKey) e.preventDefault();
              if (text.trim()) add(text);
            } else if (e.key === "Tab" && text.trim() && hints.length) {
              e.preventDefault();
              add(hints[0]);
            } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => text.trim() && add(text)}
          placeholder={value.length ? "" : placeholder}
          className="min-w-32 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-slate-400"
          aria-label="Thêm thẻ"
        />
      </div>
      {hints.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-muted">{q ? "Gợi ý:" : "Bấm để thêm:"}</span>
          {hints.map((t, n) => (
            <button
              key={t}
              type="button"
              // mousedown keeps the focus in the text box, so the typed text is not added on blur first
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => add(t)}
              className={`rounded-full px-2 py-0.5 text-[11px] ring-1 ring-inset transition-colors hover:bg-gold-light hover:text-night ${
                q && n === 0 ? "bg-[#fbf3e0] text-ink ring-gold" : "bg-white text-muted ring-line"
              }`}
              title={q && n === 0 ? "Tab để chọn" : undefined}
            >
              + {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function BulkBar({
  count,
  suggestions,
  onAdd,
  onRemove,
  onDelete,
  onClear,
  pick,
}: {
  count: number;
  suggestions: string[];
  onAdd: (tags: string[]) => void;
  onRemove: (tags: string[]) => void;
  onDelete?: () => void;
  onClear: () => void;
  pick?: () => void;
}) {
  const [tags, setTags] = useState<string[]>([]);
  return (
    <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-gold/50 bg-[#fbf3e0] px-4 py-3 shadow-sm">
      <strong className="mr-1 text-sm text-ink">Đã chọn {count}</strong>
      {pick && (
        <Button type="button" onClick={pick}>
          ✓ Dùng {count} mục đã chọn
        </Button>
      )}
      <div className="min-w-56 flex-1">
        <TagInput value={tags} onChange={setTags} suggestions={suggestions} placeholder="Thẻ để gắn / bỏ…" />
      </div>
      <Button type="button" variant="secondary" disabled={!tags.length} onClick={() => (onAdd(tags), setTags([]))}>
        + Gắn thẻ
      </Button>
      <Button type="button" variant="ghost" disabled={!tags.length} onClick={() => (onRemove(tags), setTags([]))}>
        − Bỏ thẻ
      </Button>
      {onDelete && (
        <Button type="button" variant="danger" onClick={onDelete}>
          Xoá
        </Button>
      )}
      <Button type="button" variant="ghost" onClick={onClear}>
        Bỏ chọn
      </Button>
    </div>
  );
}

function Detail({
  item,
  suggestions,
  position,
  onPrev,
  onNext,
  onClose,
  onSaved,
  onDelete,
  onPick,
  onCropped,
}: {
  item: LibraryItem;
  suggestions: string[];
  /** "3 / 40" in the filtered grid */
  position?: string;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
  onDelete: () => void;
  onPick?: () => void;
  /** a cut / edited copy was stored as a new photo */
  onCropped: (id: string) => Promise<void>;
}) {
  const [name, setName] = useState(item.name);
  const [tags, setTagState] = useState(item.tags);
  // the latest tags, also inside the Ctrl+Enter handler that runs right after the tag box adds the typed tag
  const tagsNow = useRef(item.tags);
  const setTags = (next: string[]) => {
    tagsNow.current = next;
    setTagState(next);
  };
  const [places, setPlaces] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [cropError, setCropError] = useState<string | null>(null);

  async function saveCrop(edited: File) {
    setBusy(true);
    setCropError(null);
    try {
      const { id } = await uploadEdited(edited, { label: name, original: item.path });
      setCropping(false);
      await onCropped(id);
    } catch (e) {
      setCropError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let live = true;
    fetch(`/api/admin/library?usage=${item.id}`)
      .then((r) => r.json())
      .then((j) => live && setPlaces(j.places ?? []))
      .catch(() => live && setPlaces([]));
    return () => {
      live = false;
    };
  }, [item.id]);

  const dirty = name !== item.name || tags.join("|") !== item.tags.join("|");
  /** then: "close", or go to the next / previous item of the grid (saving only when something changed) */
  async function save(then: "close" | "next" | "prev" = "close") {
    const go = () => (then === "next" && onNext ? onNext() : then === "prev" && onPrev ? onPrev() : onClose());
    const latest = tagsNow.current;
    if (name === item.name && latest.join("|") === item.tags.join("|") && then !== "close") return go();
    setBusy(true);
    setError(null);
    const { res, json } = await api("PATCH", {
      items: [{ kind: item.kind, id: item.id }],
      name,
      tags: latest,
    });
    setBusy(false);
    if (!res.ok) return setError(json.error ?? "Không lưu được.");
    await onSaved(`Đã lưu “${name}”.`);
    go();
  }

  return (
    <Modal title={`${item.kind === "video" ? "Video trong kho" : "Ảnh trong kho"}${position ? ` · ${position}` : ""}`} onClose={onClose}>
      <div
        className="grid gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"
        onKeyDown={(e) => {
          // Ctrl+Enter: save and open the next one — tag a whole series without the mouse
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            save(onNext ? "next" : "close");
          }
        }}
      >
        <Preview item={item} controls className="max-h-[60vh] w-full rounded-xl object-contain" />
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">{item.kind === "video" ? "Tên video" : "Tên / mô tả ảnh"}</span>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Thẻ</span>
            <TagInput value={tags} onChange={setTags} suggestions={suggestions} placeholder="Gõ thẻ rồi Enter" />
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-muted">
            {item.width && (
              <>
                <dt>Kích thước</dt>
                <dd className="text-ink">
                  {item.width} × {item.height}px
                </dd>
              </>
            )}
            {item.size != null && (
              <>
                <dt>Dung lượng</dt>
                <dd className="text-ink">{sizeLabel(item.size)}</dd>
              </>
            )}
            <dt>Ngày thêm</dt>
            <dd className="text-ink">{new Date(item.createdAt).toLocaleString("vi-VN")}</dd>
            {item.source && (
              <>
                <dt>Nguồn</dt>
                <dd className="truncate text-ink" title={item.source}>
                  {item.source}
                </dd>
              </>
            )}
            <dt>Đang dùng</dt>
            <dd className="text-ink">
              {places === null ? (
                "…"
              ) : places.length === 0 ? (
                "Chưa dùng ở đâu"
              ) : (
                <ul className="list-inside list-disc">
                  {places.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
            </dd>
          </dl>
          <div className="flex gap-2">
            <Input readOnly value={item.path} onFocus={(e) => e.target.select()} className="text-xs" aria-label="Đường dẫn" />
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                navigator.clipboard?.writeText(item.path);
                setCopied(true);
              }}
            >
              {copied ? "Đã chép" : "Chép link"}
            </Button>
          </div>
          {error && <Alert>{error}</Alert>}
          <div className="mt-auto flex flex-wrap gap-2">
            {onPick && (
              <Button type="button" onClick={onPick}>
                ✓ Chọn mục này
              </Button>
            )}
            <Button type="button" variant={onPick ? "secondary" : "primary"} disabled={busy} onClick={() => save()}>
              {busy ? "Đang lưu…" : "Lưu"}
            </Button>
            {item.kind === "image" && (
              <Button type="button" variant="secondary" disabled={busy} onClick={() => (setCropError(null), setCropping(true))}>
                ✂️ Cắt / chỉnh ảnh
              </Button>
            )}
            <Button type="button" variant="danger" onClick={onDelete}>
              Xoá khỏi kho
            </Button>
          </div>
          {(onPrev || onNext) && (
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <Button type="button" variant="ghost" disabled={busy || !onPrev} onClick={() => save("prev")}>
                ← Trước
              </Button>
              <Button type="button" variant="secondary" disabled={busy || !onNext} onClick={() => save("next")} className="flex-1">
                {dirty ? "Lưu & sang tiếp →" : "Sang tiếp →"}
              </Button>
              <span className="basis-full text-[11px] text-muted">Mẹo: Ctrl + Enter để lưu và mở mục kế tiếp — gắn thẻ cả loạt ảnh không cần chuột.</span>
            </div>
          )}
        </div>
      </div>
      {cropping && <ImageEditor src={fullSizeSrc(item.path)} name={name} busy={busy} error={cropError} onCancel={() => setCropping(false)} onSave={saveCrop} />}
    </Modal>
  );
}

/** open dialogs, innermost last: Esc closes only the top one */
const openModals: symbol[] = [];

/**
 * Full-screen dialog; Esc or a click on the dark backdrop closes it. Rendered into <body> so that pressing
 * Enter in its text boxes never submits the admin form the picker was opened from.
 */
export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const me = Symbol(title);
    openModals.push(me);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && openModals.at(-1) === me && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      openModals.splice(openModals.indexOf(me), 1);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, title]);
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-night/60 p-3 sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`my-auto w-full ${wide ? "max-w-6xl" : "max-w-4xl"} rounded-3xl bg-paper shadow-2xl`}>
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-muted hover:bg-black/5 hover:text-ink" aria-label="Đóng">
            ✕
          </button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** "📚 Chọn từ kho" button + the picker dialog. `onPick` gets the chosen paths (one unless `multiple`). */
export function LibraryPickerButton({
  accept,
  multiple = false,
  onPick,
  uploadLabel,
  label,
  disabled,
}: {
  accept: LibraryKind;
  multiple?: boolean;
  onPick: (paths: string[]) => void;
  uploadLabel?: string;
  label?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button type="button" variant="secondary" disabled={disabled} onClick={() => setOpen(true)}>
        {label ?? "📚 Chọn từ kho"}
      </Button>
      {open && (
        <Modal title={`Kho ảnh & video — chọn ${accept === "video" ? "video" : multiple ? "ảnh (chọn được nhiều)" : "ảnh"}`} onClose={close} wide>
          <MediaLibrary
            mode="pick"
            accept={accept}
            multiple={multiple}
            uploadLabel={uploadLabel}
            onPick={(paths) => {
              if (!paths.length) return;
              onPick(paths);
              setOpen(false);
            }}
          />
        </Modal>
      )}
    </>
  );
}
