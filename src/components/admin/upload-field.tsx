"use client";

import { useRef, useState, type ReactNode } from "react";
import { imgPath } from "@/lib/media-url";
import { fullSizeSrc, ImageEditor, uploadEdited } from "./image-editor";
import { LibraryPickerButton } from "./media-library";
import { Button, Input, Select } from "./ui";

/**
 * Photo or video picker for admin forms: pick one from Kho ảnh & video, upload a file (or, for photos, paste a link), and the stored URL
 * goes into the form — as a hidden input `name` (uncontrolled forms) and/or through `onChange` (editors that
 * keep their own state). The file is stored at once by /api/admin/upload; the form still has to be saved.
 */
export function UploadField({
  kind,
  name,
  value,
  onChange,
  label,
  library,
  compact = false,
  stacked = false,
  overlay,
}: {
  kind: "image" | "video";
  name?: string;
  value: string;
  onChange: (path: string) => void;
  /** used for the file name in the URL (image SEO), e.g. the tour name */
  label?: string;
  /** image files in /public/images that can be picked instead of uploading */
  library?: string[];
  compact?: boolean;
  /** large photo on top, controls below: for the photo column of a "text left, photo right" form */
  stacked?: boolean;
  /** text laid over the large photo, as on the website (stacked only) */
  overlay?: ReactNode;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** the photo open in the editor: a file just chosen (blob URL) or the current one */
  const [editing, setEditing] = useState<{ src: string; file?: File } | null>(null);

  function closeEditor() {
    if (editing?.file) URL.revokeObjectURL(editing.src);
    setEditing(null);
    if (file.current) file.current.value = "";
  }

  async function saveEdited(edited: File) {
    setBusy(true);
    setError(null);
    try {
      const { path } = await uploadEdited(edited, { label, original: editing?.file ? undefined : value });
      onChange(path);
      closeEditor();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function send(picked: File | null, link: string) {
    if (!picked && !link) return;
    setBusy(true);
    setError(null);
    const data = new FormData();
    data.set("kind", kind);
    if (label) data.set("label", label);
    if (picked) data.set("file", picked);
    else data.set("url", link);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: data });
      const json = await res.json().catch(() => ({ error: res.status === 413 ? "File quá lớn so với giới hạn của máy chủ." : "Lỗi máy chủ." }));
      if (!res.ok) throw new Error(json.error ?? "Không tải lên được.");
      onChange(json.path);
      setUrl("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }

  const src = value ? imgPath(value) : "";
  const box = stacked ? "relative aspect-video w-full" : compact ? "h-20 w-28" : kind === "video" ? "h-48 w-28" : "h-28 w-40";
  const otherSources = (
    <>
      {kind === "image" && (
        <div className="flex gap-2">
          <Input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…hoặc dán link ảnh (web, Google Drive)" aria-label="Link ảnh" />
          <Button type="button" variant="ghost" disabled={busy || !url.trim()} onClick={() => send(null, url.trim())}>
            Lấy
          </Button>
        </div>
      )}
      {kind === "image" && library && library.length > 0 && (
        <Select value={library.includes(value) ? value : ""} onChange={(e) => e.target.value && onChange(e.target.value)} aria-label="Ảnh có sẵn">
          <option value="">…hoặc chọn ảnh có sẵn trên website</option>
          {library.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
      )}
      <p className="text-xs text-muted">
        {kind === "video" ? "MP4 dọc 9:16, tối đa 60 MB. Video dài: đăng YouTube / Facebook rồi dán link bên dưới." : "JPG, PNG, WebP — tối đa 25 MB, website tự nén và cắt cỡ."}
      </p>
    </>
  );
  return (
    <div className={stacked ? "flex flex-col gap-3" : "flex flex-wrap items-start gap-4"}>
      {name && <input type="hidden" name={name} value={value} />}
      <div className={`${box} shrink-0 overflow-hidden rounded-2xl border border-line bg-ivory`}>
        {!src ? (
          <span className="grid h-full place-items-center px-2 text-center text-xs text-muted">{kind === "video" ? "Chưa có video" : "Chưa có ảnh"}</span>
        ) : kind === "video" ? (
          <video src={src} className="h-full w-full object-cover" muted playsInline controls preload="metadata" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview; may be a database photo
          <img src={src} alt="" className="h-full w-full object-cover" />
        )}
        {stacked && src && overlay && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-4 pb-4 pt-14 text-white">{overlay}</div>
        )}
      </div>
      <div className={stacked ? "flex flex-col gap-2" : "flex min-w-56 flex-1 flex-col gap-2"}>
        <input
          ref={file}
          type="file"
          className="hidden"
          accept={kind === "video" ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp,image/avif"}
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            // photos open in the editor first (crop / rotate), videos go up at once
            if (f && kind === "image") setEditing({ src: URL.createObjectURL(f), file: f });
            else send(f, "");
          }}
        />
        <div className={`flex flex-wrap items-center ${stacked ? "gap-1.5 [&>button]:px-2.5" : "gap-2"}`}>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => file.current?.click()}>
            {busy ? "Đang tải lên…" : kind === "video" ? (value ? "Đổi video" : "⬆ Tải video lên") : value ? "Đổi ảnh" : "⬆ Tải ảnh lên"}
          </Button>
          <LibraryPickerButton accept={kind} uploadLabel={label} disabled={busy} onPick={([path]) => onChange(path)} />
          {kind === "image" && value && !/^https?:/.test(src) && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setEditing({ src: fullSizeSrc(value) })}>
              ✂️ Cắt / chỉnh
            </Button>
          )}
          {value && (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => onChange("")}>
              Gỡ
            </Button>
          )}
        </div>
        {stacked ? (
          <details>
            <summary className="cursor-pointer select-none text-xs text-muted hover:text-ink">Dán link hoặc chọn ảnh có sẵn</summary>
            <div className="mt-2 flex flex-col gap-2">{otherSources}</div>
          </details>
        ) : (
          otherSources
        )}
        {error && <p className="text-xs text-rose-700">{error}</p>}
      </div>
      {editing && (
        <ImageEditor
          src={editing.src}
          name={editing.file?.name ?? label}
          busy={busy}
          error={error}
          onCancel={closeEditor}
          onSkip={
            editing.file
              ? () => {
                  const original = editing.file!;
                  closeEditor();
                  send(original, "");
                }
              : undefined
          }
          onSave={saveEdited}
        />
      )}
    </div>
  );
}
