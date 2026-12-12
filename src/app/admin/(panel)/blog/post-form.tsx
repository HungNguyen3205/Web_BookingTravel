"use client";

import { useRef, useState } from "react";
import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { Button, Card, Field, Input, Textarea } from "@/components/admin/ui";
import { LibraryPickerButton } from "@/components/admin/media-library";
import { UploadField } from "@/components/admin/upload-field";
import { imgPath } from "@/lib/media-url";
import { deletePost, savePost } from "./actions";

export type PostValues = {
  id?: string;
  slug: string;
  title: string;
  titleVi: string;
  titleKo: string | null;
  excerpt: string | null;
  excerptVi: string | null;
  excerptKo: string | null;
  body: string;
  bodyVi: string;
  bodyKo: string | null;
  cover: string | null;
  photos: string[];
  fbUrl: string | null;
  published: boolean;
};

const LANGS = [
  { key: "vi", label: "Tiếng Việt", title: "titleVi", excerpt: "excerptVi", body: "bodyVi", required: true },
  { key: "en", label: "English", title: "title", excerpt: "excerpt", body: "body", required: false },
  { key: "ko", label: "한국어", title: "titleKo", excerpt: "excerptKo", body: "bodyKo", required: false },
] as const;
type Lang = (typeof LANGS)[number];

export function PostForm({ values }: { values: PostValues }) {
  const [cover, setCover] = useState(values.cover ?? "");
  const [photos, setPhotos] = useState(values.photos);
  const [tab, setTab] = useState<Lang["key"]>("vi");
  const [title, setTitle] = useState(values.title);
  return (
    <EntityForm action={savePost} id={values.id} back="/admin/blog" bare submitLabel="Lưu bài viết">
      {(e) => {
        const bad = (l: Lang) => !!(e[l.title] || e[l.excerpt] || e[l.body]);
        return (
          <>
            <Card title="Nội dung bài viết">
              <div className="p-5">
                <div className="mb-5 flex flex-wrap gap-2" role="tablist">
                  {LANGS.map((l) => (
                    <button
                      key={l.key}
                      type="button"
                      role="tab"
                      aria-selected={tab === l.key}
                      onClick={() => setTab(l.key)}
                      className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${tab === l.key ? "border-night bg-night text-white" : "border-line bg-white text-ink hover:border-gold"} ${bad(l) ? "ring-2 ring-rose-400" : ""}`}
                    >
                      {l.label}
                      {!l.required && <span className="opacity-60"> (không bắt buộc)</span>}
                      {bad(l) && " ⚠"}
                    </button>
                  ))}
                </div>
                {/* all three stay in the form (only hidden), so one Save stores every language */}
                {LANGS.map((l) => (
                  <div key={l.key} className={tab === l.key ? "flex flex-col gap-4" : "hidden"} lang={l.key}>
                    <Field label={`Tiêu đề (${l.label})`} error={e[l.title]}>
                      <Input name={l.title} defaultValue={values[l.title] ?? ""} onBlur={l.key === "en" ? (ev) => setTitle(ev.target.value) : undefined} />
                    </Field>
                    <Field label={`Tóm tắt (${l.label})`} error={e[l.excerpt]} hint="1–2 câu hiện ở danh sách bài và khi chia sẻ link. Để trống = lấy đoạn đầu bài.">
                      <Textarea name={l.excerpt} rows={2} defaultValue={values[l.excerpt] ?? ""} />
                    </Field>
                    <BodyEditor name={l.body} label={`Nội dung (${l.label})`} initial={values[l.body] ?? ""} error={e[l.body]} imageLabel={title} />
                  </div>
                ))}
                {tab !== "vi" && <p className="mt-3 text-xs text-muted">Để trống = trang {tab === "en" ? "tiếng Anh hiện bản tiếng Việt" : "/ko hiện bản tiếng Anh"}.</p>}
              </div>
            </Card>
            <Card title={`Album ảnh${photos.length ? ` — ${photos.length} ảnh` : ""}`}>
              <div className="p-5">
                <AlbumField photos={photos} onChange={setPhotos} cover={cover} onCover={setCover} label={title} />
              </div>
            </Card>
            {/* only for a post made from a Facebook link (Admin → Blog → "Link Facebook"): written posts have no such field */}
            {values.fbUrl && (
              <Card title="Bài Facebook của bài viết này">
                <div className="p-5">
                  <Field label="Link bài viết Facebook" error={e.fbUrl} hint="Bài này được tạo từ link Facebook. Đổi link để hiện bài khác; xóa trống ô này để bỏ khung Facebook (khi đó bài cần có nội dung hoặc album ảnh).">
                    <Input name="fbUrl" type="url" defaultValue={values.fbUrl} placeholder="https://www.facebook.com/…/posts/…" />
                  </Field>
                </div>
              </Card>
            )}
            <Card title="Ảnh bìa">
              <div className="p-5">
                <UploadField kind="image" name="cover" value={cover} onChange={setCover} label={title} />
                <p className="mt-2 text-xs text-muted">Ảnh ngang, rộng từ 1600px là đẹp nhất. Hiện ở đầu bài, danh sách blog và khi chia sẻ lên Facebook / Zalo. Để trống = dùng ảnh đầu tiên của album.</p>
              </div>
            </Card>
            <Card title="Đăng bài">
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <Field label="Địa chỉ bài viết (slug)" error={e.slug} hint="Để trống = tự tạo từ tiêu đề tiếng Anh. Ví dụ: best-time-to-visit-da-nang">
                  <Input name="slug" defaultValue={values.slug} placeholder="best-time-to-visit-da-nang" />
                </Field>
                <label className="flex items-start gap-2 self-center text-sm">
                  <input type="checkbox" name="published" defaultChecked={values.published} className="mt-0.5 h-4 w-4 accent-[#0b1e3a]" />
                  <span>
                    <b>Đăng lên website</b>
                    <span className="block text-xs text-muted">Bỏ chọn = lưu nháp, khách chưa thấy.</span>
                  </span>
                </label>
              </div>
            </Card>
          </>
        );
      }}
    </EntityForm>
  );
}

/** The text of one language, with buttons that put a heading, a list, a link or an uploaded photo at the cursor. */
function BodyEditor({ name, label, initial, error, imageLabel }: { name: string; label: string; initial: string; error?: string; imageLabel: string }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  /** Insert a block on its own lines at the cursor. */
  function insert(block: string) {
    const el = area.current;
    const at = el ? el.selectionStart : text.length;
    const before = text.slice(0, at).replace(/\n*$/, "");
    const after = text.slice(el ? el.selectionEnd : at).replace(/^\n*/, "");
    setText(`${before}${before ? "\n\n" : ""}${block}${after ? "\n\n" : ""}${after}`);
    const pos = (before ? before.length + 2 : 0) + block.length;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  }
  /** Wrap the selected words, e.g. **bold**. */
  function wrap(open: string, close: string, placeholder: string) {
    const el = area.current;
    if (!el) return;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    const picked = text.slice(a, b) || placeholder;
    setText(`${text.slice(0, a)}${open}${picked}${close}${text.slice(b)}`);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + open.length, a + open.length + picked.length);
    });
  }
  async function addPhotos(picked: File[]) {
    if (!picked.length) return;
    setBusy(true);
    setProblem(null);
    try {
      const paths: string[] = [];
      for (const f of picked) paths.push(await uploadPhoto(f, imageLabel));
      insert(paths.map((p) => `![Chú thích ảnh](${p})`).join("\n\n"));
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium uppercase tracking-wider text-muted">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" variant="secondary" onClick={() => insert("## Tiêu đề mục")}>
          Tiêu đề mục
        </Button>
        <Button type="button" variant="secondary" onClick={() => wrap("**", "**", "chữ đậm")}>
          <b>Đậm</b>
        </Button>
        <Button type="button" variant="secondary" onClick={() => insert("- Ý thứ nhất\n- Ý thứ hai")}>
          Danh sách
        </Button>
        <Button type="button" variant="secondary" onClick={() => wrap("[", "](https://)", "chữ hiển thị")}>
          Link
        </Button>
        <Button type="button" variant="secondary" onClick={() => insert("> Câu trích dẫn")}>
          Trích dẫn
        </Button>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="hidden" onChange={(e) => addPhotos([...(e.target.files ?? [])])} />
        <Button type="button" variant="secondary" disabled={busy} onClick={() => file.current?.click()}>
          {busy ? "Đang tải ảnh…" : "🖼 Chèn ảnh"}
        </Button>
        <LibraryPickerButton accept="image" multiple label="📚 Chèn ảnh từ kho" onPick={(paths) => insert(paths.map((p) => `![Chú thích ảnh](${p})`).join("\n\n"))} />
      </div>
      <Textarea ref={area} name={name} rows={18} value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-[13px] leading-relaxed" />
      {error ? (
        <span className="text-xs text-rose-700">{error}</span>
      ) : (
        <span className="text-xs text-muted">Mỗi đoạn cách nhau một dòng trống. Ảnh chèn vào nằm trên một dòng riêng; sửa chữ trong [ ] để đổi chú thích ảnh.</span>
      )}
      {problem && <span className="text-xs text-rose-700">{problem}</span>}
    </div>
  );
}

/** Store one picture through /api/admin/upload; answers with its "/media/…" path. */
async function uploadPhoto(file: File, label: string) {
  const data = new FormData();
  data.set("kind", "image");
  data.set("file", file);
  if (label) data.set("label", label);
  const res = await fetch("/api/admin/upload", { method: "POST", body: data });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${file.name}: ${json.error ?? "không tải được ảnh."}`);
  return json.path as string;
}

const MAX_ALBUM = 60;

/** The post's album: pick many photos at once, reorder, remove, or make one the cover. Saved with the form as a JSON list. */
function AlbumField({ photos, onChange, cover, onCover, label }: { photos: string[]; onChange: (next: string[]) => void; cover: string; onCover: (path: string) => void; label: string }) {
  const file = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  async function add(picked: File[]) {
    if (!picked.length) return;
    const room = MAX_ALBUM - photos.length;
    const failed: string[] = picked.length > room ? [`Album tối đa ${MAX_ALBUM} ảnh — bỏ qua ${picked.length - room} ảnh cuối.`] : [];
    let next = photos;
    for (const [i, f] of picked.slice(0, room).entries()) {
      setProgress(`Đang tải ảnh ${i + 1}/${Math.min(picked.length, room)}…`);
      try {
        const path = await uploadPhoto(f, label);
        if (!next.includes(path)) {
          next = [...next, path];
          onChange(next);
        }
      } catch (e) {
        failed.push((e as Error).message);
      }
    }
    setProblems(failed);
    setProgress(null);
    if (file.current) file.current.value = "";
  }
  function move(i: number, by: number) {
    const next = [...photos];
    const [p] = next.splice(i, 1);
    next.splice(i + by, 0, p);
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="photos" value={JSON.stringify(photos)} />
      <input ref={file} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => add([...(e.target.files ?? [])])} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" disabled={!!progress || photos.length >= MAX_ALBUM} onClick={() => file.current?.click()}>
          {progress ?? "⬆ Thêm ảnh (chọn nhiều ảnh một lúc)"}
        </Button>
        <LibraryPickerButton
          accept="image"
          multiple
          uploadLabel={label}
          disabled={!!progress || photos.length >= MAX_ALBUM}
          onPick={(paths) => onChange([...photos, ...paths.filter((p) => !photos.includes(p))].slice(0, MAX_ALBUM))}
        />
        <span className="text-xs text-muted">Album hiện dưới nội dung bài, giống bài đăng Facebook; khách bấm vào để xem ảnh lớn. Dùng chung cho cả 3 ngôn ngữ.</span>
      </div>
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {photos.map((p, i) => (
            <li key={p} className="overflow-hidden rounded-xl border border-line bg-ivory">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              <img src={imgPath(p).replace(/^(\/media\/.+)\.webp$/, "$1.sm.webp")} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              <div className="flex items-center justify-between gap-1 px-1.5 py-1 text-xs">
                <span className="flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded px-1.5 py-0.5 hover:bg-white disabled:opacity-30" aria-label="Chuyển lên trước">
                    ←
                  </button>
                  <button type="button" disabled={i === photos.length - 1} onClick={() => move(i, 1)} className="rounded px-1.5 py-0.5 hover:bg-white disabled:opacity-30" aria-label="Chuyển ra sau">
                    →
                  </button>
                </span>
                <button type="button" onClick={() => onCover(p)} className={`rounded px-1.5 py-0.5 hover:bg-white ${cover === p ? "font-semibold text-ink" : "text-muted"}`}>
                  {cover === p ? "★ Bìa" : "Làm bìa"}
                </button>
                <button type="button" onClick={() => onChange(photos.filter((x) => x !== p))} className="rounded px-1.5 py-0.5 text-rose-700 hover:bg-white" aria-label="Gỡ ảnh khỏi album">
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {problems.map((p) => (
        <span key={p} className="text-xs text-rose-700">
          {p}
        </span>
      ))}
    </div>
  );
}

export function DeletePost({ id, name }: { id: string; name: string }) {
  return <DeleteForm action={deletePost} id={id} what={`bài viết “${name}”`} />;
}
