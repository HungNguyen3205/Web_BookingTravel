"use client";

import { useRef, useState, useTransition } from "react";
import { Alert, Button, Card, Input, Select } from "@/components/admin/ui";
import { addGalleryPhotos, removeGalleryPhoto, updateGalleryPhoto } from "./actions";

export type GalleryRow = { id: number; src: string; category: string; caption: string | null; captionVi: string | null; captionKo: string | null };
const CATEGORIES = [
  ["places", "Điểm đến"],
  ["guests", "Khoảnh khắc cùng khách"],
  ["car", "Xe riêng & đưa đón"],
] as const;
/** database photos have a small copy; files in /public are used as they are */
const thumb = (src: string) => (src.startsWith("/media/") ? src.replace(/\.webp$/, ".sm.webp") : src);

/** Admin → Thư viện ảnh: upload many photos at once, then caption, regroup or remove each one. */
export function GalleryManager({ rows }: { rows: GalleryRow[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<string>("guests");
  const [filter, setFilter] = useState<string>("all");
  const [progress, setProgress] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [, startTransition] = useTransition();

  async function upload(files: File[]) {
    if (!files.length) return;
    setMsg(null);
    const paths: string[] = [];
    const failed: string[] = [];
    for (const [i, file] of files.entries()) {
      setProgress(`Đang tải ${i + 1} / ${files.length}…`);
      const data = new FormData();
      data.set("kind", "image");
      data.set("file", file);
      try {
        const res = await fetch("/api/admin/upload", { method: "POST", body: data });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error);
        paths.push(json.path);
      } catch {
        failed.push(file.name);
      }
    }
    if (input.current) input.current.value = "";
    if (!paths.length) {
      setProgress(null);
      setMsg({ ok: false, text: `Không tải được: ${failed.join(", ")}` });
      return;
    }
    setProgress("Đang thêm vào thư viện…");
    startTransition(async () => {
      const result = await addGalleryPhotos(paths, category);
      setProgress(null);
      setMsg({ ok: !!result.ok && !failed.length, text: `${result.message ?? ""}${failed.length ? ` Không tải được: ${failed.join(", ")}.` : ""}` });
    });
  }

  const shown = filter === "all" ? rows : rows.filter((r) => r.category === filter);
  return (
    <div className="flex flex-col gap-6">
      <Card title="Thêm ảnh">
        <div className="flex flex-wrap items-end gap-4 p-5">
          <label className="flex min-w-52 flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Nhóm ảnh</span>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          </label>
          <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => upload([...(e.target.files ?? [])])} />
          <Button type="button" disabled={!!progress} onClick={() => input.current?.click()}>
            {progress ?? "⬆ Chọn ảnh để tải lên (chọn được nhiều ảnh)"}
          </Button>
          <p className="basis-full text-xs text-muted">JPG, PNG, WebP — tối đa 25 MB mỗi ảnh. Website tự nén; ảnh mới nằm đầu thư viện.</p>
          {msg && (
            <div className="basis-full">
              <Alert tone={msg.ok ? "green" : "amber"}>{msg.text}</Alert>
            </div>
          )}
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        {[["all", "Tất cả"] as const, ...CATEGORIES].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${filter === k ? "border-night bg-night text-white" : "border-line bg-white text-ink hover:border-gold"}`}
          >
            {label} <span className="opacity-60">{k === "all" ? rows.length : rows.filter((r) => r.category === k).length}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">Chưa có ảnh nào trong nhóm này.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((r) => (
            <Tile key={r.id} row={r} />
          ))}
        </div>
      )}
    </div>
  );
}

function Tile({ row }: { row: GalleryRow }) {
  const [v, setV] = useState({ category: row.category, caption: row.caption ?? "", captionVi: row.captionVi ?? "", captionKo: row.captionKo ?? "" });
  const [note, setNote] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = v.category !== row.category || v.caption !== (row.caption ?? "") || v.captionVi !== (row.captionVi ?? "") || v.captionKo !== (row.captionKo ?? "");
  const run = (job: () => Promise<{ ok?: boolean; message?: string }>) =>
    startTransition(async () => {
      const result = await job();
      setNote(result.message ?? null);
    });

  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-paper ${pending ? "opacity-60" : ""}`}>
      <div className="aspect-[4/3] bg-ivory">
        {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
        <img src={thumb(row.src)} alt="" loading="lazy" className="h-full w-full object-cover" />
      </div>
      <div className="flex flex-col gap-2 p-3">
        <Select value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })} aria-label="Nhóm ảnh">
          {CATEGORIES.map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </Select>
        <Input value={v.captionVi} onChange={(e) => setV({ ...v, captionVi: e.target.value })} placeholder="Chú thích (Tiếng Việt)" aria-label="Chú thích tiếng Việt" />
        <Input value={v.caption} onChange={(e) => setV({ ...v, caption: e.target.value })} placeholder="Caption (English)" aria-label="Chú thích tiếng Anh" />
        <Input value={v.captionKo} onChange={(e) => setV({ ...v, captionKo: e.target.value })} placeholder="캡션 (한국어)" aria-label="Chú thích tiếng Hàn" lang="ko" />
        <div className="flex items-center justify-between gap-2">
          <Button type="button" variant="secondary" disabled={!dirty || pending} onClick={() => run(() => updateGalleryPhoto(row.id, v))}>
            Lưu
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={pending}
            onClick={() => {
              if (confirm("Gỡ ảnh này khỏi thư viện? Không thể hoàn tác.")) run(() => removeGalleryPhoto(row.id));
            }}
          >
            Xóa
          </Button>
        </div>
        {note && <p className="text-xs text-muted">{note}</p>}
      </div>
    </div>
  );
}
