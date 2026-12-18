"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { fullSizeSrc, ImageEditor } from "@/components/admin/image-editor";
import { LibraryPickerButton } from "@/components/admin/media-library";
import { Alert, Button, Card, Field, Input, Textarea } from "@/components/admin/ui";
import { mediaIdOf } from "@/lib/library-tags";
import { addSpot, deleteSpot, saveDestination, saveSpot } from "./actions";

/** EN / VI / KO inputs side by side for one text. */
function Trio({ label, name, values, errors, rows, required }: { label: string; name: string; values: Record<string, string | null>; errors: Record<string, string | undefined>; rows?: number; required?: boolean }) {
  const langs = [
    ["", "EN", required],
    ["Vi", "VI", required],
    ["Ko", "KO", false],
  ] as const;
  return (
    <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
      {langs.map(([suffix, tag, req]) => {
        const key = `${name}${suffix}`;
        return (
          <Field key={key} label={`${label} (${tag})`} error={errors[key]} hint={tag === "KO" ? "Để trống sẽ dùng bản EN" : undefined}>
            {rows ? <Textarea name={key} rows={rows} defaultValue={values[key] ?? ""} required={req} /> : <Input name={key} defaultValue={values[key] ?? ""} required={req} />}
          </Field>
        );
      })}
    </div>
  );
}

export type DestinationValues = Record<string, string | null> & { id: string };

export function DestinationForm({ values, artHasTitle, active, sortOrder }: { values: DestinationValues; artHasTitle: boolean; active: boolean; sortOrder: number }) {
  return (
    <EntityForm action={saveDestination} id={values.id} submitLabel="Lưu điểm đến">
      {(e) => (
        <>
          <Trio label="Tên" name="name" values={values} errors={e} required />
          <Trio label="Câu giới thiệu" name="tagline" values={values} errors={e} required />
          <Trio label="Đoạn mở đầu" name="intro" values={values} errors={e} rows={6} required />
          <Trio label="Khoảng cách" name="distance" values={values} errors={e} />
          <Field label="Thứ tự hiển thị" error={e.sortOrder}>
            <Input name="sortOrder" type="number" min={0} defaultValue={sortOrder} />
          </Field>
          <div className="flex flex-col justify-end gap-2 pb-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="active" defaultChecked={active} className="h-4 w-4 accent-[#0b1e3a]" />
              Hiển thị trên website
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="artHasTitle" defaultChecked={artHasTitle} className="h-4 w-4 accent-[#0b1e3a]" />
              Ảnh nghệ thuật đã có sẵn chữ tên địa danh (không in chữ đè lên ảnh)
            </label>
          </div>
        </>
      )}
    </EntityForm>
  );
}

export function SpotForm({ values, sortOrder }: { values: Record<string, string | null> & { id: string }; sortOrder: number }) {
  return (
    <EntityForm action={saveSpot} id={values.id} submitLabel="Lưu địa danh" bare>
      {(e) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Trio label="Tên địa danh" name="name" values={values} errors={e} required />
          <Trio label="Dòng nhỏ phía trên" name="kicker" values={values} errors={e} />
          <Trio label="Mô tả" name="body" values={values} errors={e} rows={5} required />
          <Field label="Thứ tự (10, 20, 30…)" error={e.sortOrder}>
            <Input name="sortOrder" type="number" min={0} defaultValue={sortOrder} />
          </Field>
        </div>
      )}
    </EntityForm>
  );
}

export function AddSpot({ destinationId }: { destinationId: string }) {
  return (
    <EntityForm action={addSpot} id={destinationId} submitLabel="+ Thêm địa danh" bare>
      {() => null}
    </EntityForm>
  );
}

export function DeleteSpot({ id, name }: { id: string; name: string }) {
  return <DeleteForm action={deleteSpot} id={id} what={`địa danh “${name}”`} />;
}

/** Change a photo: upload a file or paste a link (website / Google Drive), or crop / edit the current one. */
export function PhotoSlot({ target, id, src, label }: { target: "art" | "art-mobile" | "spot"; id: string; src: string | null; label: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ src: string; name: string; from?: string; blob?: boolean } | null>(null);
  const [, startTransition] = useTransition();
  const ratio = target === "art-mobile" ? 9 / 16 : null;

  function closeEditor() {
    if (editing?.blob) URL.revokeObjectURL(editing.src);
    setEditing(null);
  }

  async function submit(form: HTMLFormElement | null, extra: { mediaId?: string; file?: File; from?: string } = {}) {
    setBusy(true);
    setError(null);
    setDone(false);
    const data = form ? new FormData(form) : new FormData();
    if (extra.mediaId) data.set("mediaId", extra.mediaId);
    if (extra.file) {
      data.set("file", extra.file);
      data.delete("url");
    }
    if (extra.from) data.set("from", extra.from);
    data.set("target", target);
    data.set("id", id);
    try {
      const res = await fetch("/api/admin/guides/photo", { method: "POST", body: data });
      const json = await res.json().catch(() => ({ error: "Lỗi máy chủ." }));
      if (!res.ok) throw new Error(json.error ?? "Không đổi được ảnh.");
      form?.reset();
      closeEditor();
      setDone(true);
      startTransition(() => router.refresh());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className={`relative overflow-hidden rounded-xl bg-slate-100 ${target === "art-mobile" ? "mx-auto aspect-[9/16] w-1/2" : "aspect-[4/3]"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt={label} className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-sm text-muted">Chưa có ảnh</span>}
      </div>
      <form
        ref={formRef}
        className="flex flex-col gap-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          submit(ev.currentTarget);
        }}
      >
        <Input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={(ev) => {
            const f = ev.currentTarget.files?.[0];
            if (f) setEditing({ src: URL.createObjectURL(f), name: f.name, blob: true });
          }}
        />
        <Input name="url" type="url" placeholder="…hoặc dán link ảnh (web, Google Drive)" />
        <Input name="credit" placeholder="Nguồn ảnh (nếu cần ghi), vd: Tên tác giả · CC BY 2.0" />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="ghost" disabled={busy}>
            {busy ? "Đang xử lý ảnh…" : "Đổi ảnh"}
          </Button>
          <LibraryPickerButton
            accept="image"
            disabled={busy}
            onPick={([path]) => {
              const picked = mediaIdOf(path);
              if (picked) submit(null, { mediaId: picked });
              else setError("Chỉ chọn được ảnh đã lưu trong kho.");
            }}
          />
          {src && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              // edit the full-size copy, not the small preview
              onClick={() => setEditing({ src: fullSizeSrc(src), name: label, from: mediaIdOf(src) ?? undefined })}
            >
              ✂️ Cắt / chỉnh ảnh
            </Button>
          )}
        </div>
        {error && <Alert>{error}</Alert>}
        {done && <Alert tone="green">Đã đổi ảnh, website đã cập nhật.</Alert>}
      </form>
      {editing && (
        <ImageEditor
          src={editing.src}
          name={editing.name}
          initialAspect={ratio}
          busy={busy}
          error={error}
          onCancel={closeEditor}
          onSkip={editing.blob ? () => submit(formRef.current) : undefined}
          onSave={(file) => submit(formRef.current, { file, from: editing.from })}
        />
      )}
    </div>
  );
}

/** Photo bundle: download all destination photos as one file, or load one (moving PC → live site). */
export function BundlePanel() {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card title="Gói ảnh điểm đến">
      <div className="grid gap-5 p-5 lg:grid-cols-2">
        <div className="text-sm text-muted">
          <p>
            Ảnh được lưu trong database, không nằm trong code. Dùng <b>gói ảnh</b> (1 file .json.gz) để sao lưu, hoặc để chuyển toàn bộ ảnh từ máy tính lên website thật một lần.
          </p>
          <a href="/api/admin/guides/bundle" download className="mt-3 inline-block font-medium text-ink underline">
            ⬇ Tải gói ảnh hiện tại
          </a>
        </div>
        <form
          className="flex flex-col gap-2"
          onSubmit={async (ev) => {
            ev.preventDefault();
            const form = ev.currentTarget;
            setBusy(true);
            setMsg(null);
            try {
              const res = await fetch("/api/admin/guides/bundle", { method: "POST", body: new FormData(form) });
              const json = await res.json().catch(() => ({ error: "Lỗi máy chủ." }));
              if (!res.ok) throw new Error(json.error);
              setMsg({ ok: true, text: `Đã nhập ${json.photos} ảnh, gắn vào ${json.attached} vị trí.` });
              form.reset();
              router.refresh();
            } catch (e) {
              setMsg({ ok: false, text: (e as Error).message });
            } finally {
              setBusy(false);
            }
          }}
        >
          <Input name="file" type="file" accept=".gz,application/gzip" required />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="overwrite" className="h-4 w-4 accent-[#0b1e3a]" />
            Thay cả những ảnh đã có (mặc định chỉ điền chỗ còn trống)
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? "Đang nhập…" : "Nhập gói ảnh"}
          </Button>
          {msg && <Alert tone={msg.ok ? "green" : "red"}>{msg.text}</Alert>}
        </form>
      </div>
    </Card>
  );
}
