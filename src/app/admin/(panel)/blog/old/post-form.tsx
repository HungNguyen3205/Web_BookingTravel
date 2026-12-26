"use client";

import { useRef, useState } from "react";
import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { Button, Card, Field, Input, Textarea } from "@/components/admin/ui";
import { LibraryPickerButton } from "@/components/admin/media-library";
import { fullSizeSrc, ImageEditor, uploadEdited } from "@/components/admin/image-editor";
import { UploadField } from "@/components/admin/upload-field";
import { imgPath } from "@/lib/media-url";
import { BlogRichEditor } from "@/components/admin/blog-rich-editor";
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

export function PostForm({ values }: { values: PostValues }) {
  const [cover, setCover] = useState(values.cover ?? "");
  const [photos, setPhotos] = useState(values.photos);
  const [title, setTitle] = useState(values.titleVi);
  return (
    <EntityForm action={savePost} id={values.id} back="/admin/blog/old" bare submitLabel="Lưu bài viết">
      {(e) => {
        return (
          <>
            <Card title="Nội dung bài viết">
              <div className="p-5">
                <p className="mb-5 text-sm text-muted">Chỉ nhập tiếng Việt. Website tự dịch sang tiếng Anh và tiếng Hàn khi khách mở trang.</p>
                <input type="hidden" name="title" value={values.title} />
                <input type="hidden" name="titleKo" value={values.titleKo ?? ""} />
                <input type="hidden" name="excerpt" value={values.excerpt ?? ""} />
                <input type="hidden" name="excerptKo" value={values.excerptKo ?? ""} />
                <textarea hidden name="body" defaultValue={values.body} />
                <textarea hidden name="bodyKo" defaultValue={values.bodyKo ?? ""} />
                <div className="flex flex-col gap-4" lang="vi">
                  <Field label="Tiêu đề" error={e.titleVi}>
                    <Input name="titleVi" defaultValue={values.titleVi} onBlur={(ev) => setTitle(ev.target.value)} />
                  </Field>
                  <Field label="Tóm tắt" error={e.excerptVi} hint="1–2 câu hiện ở danh sách bài và khi chia sẻ link. Để trống = lấy đoạn đầu bài.">
                    <Textarea name="excerptVi" rows={2} defaultValue={values.excerptVi ?? ""} />
                  </Field>
                  <BlogRichEditor name="bodyVi" label="Nội dung" initial={values.bodyVi} error={e.bodyVi} imageLabel={title} />
                </div>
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

/** Store one picture through /api/admin/upload; answers with its /media path. */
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
  /** the album photo open in the editor */
  const [cropping, setCropping] = useState<string | null>(null);
  const [cropBusy, setCropBusy] = useState(false);
  const [cropError, setCropError] = useState<string | null>(null);

  async function saveCrop(edited: File) {
    if (!cropping) return;
    setCropBusy(true);
    setCropError(null);
    try {
      const { path } = await uploadEdited(edited, { label, original: cropping });
      // the cut copy takes the old photo's place (and stays the cover if it was)
      onChange(photos.map((x) => (x === cropping ? path : x)).filter((x, i, all) => all.indexOf(x) === i));
      if (cover === cropping) onCover(path);
      setCropping(null);
    } catch (e) {
      setCropError((e as Error).message);
    } finally {
      setCropBusy(false);
    }
  }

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
                <button type="button" onClick={() => (setCropError(null), setCropping(p))} className="rounded px-1.5 py-0.5 hover:bg-white" title="Cắt / chỉnh ảnh" aria-label="Cắt / chỉnh ảnh">
                  ✂️
                </button>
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
      {cropping && <ImageEditor src={fullSizeSrc(cropping)} name={label} busy={cropBusy} error={cropError} onCancel={() => setCropping(null)} onSave={saveCrop} />}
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
