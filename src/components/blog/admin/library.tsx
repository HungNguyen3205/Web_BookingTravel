"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Alert, Button, Card, EmptyState, Input } from "@/components/admin/ui";
import type { AssetView } from "@/lib/blog/types";
import { call, IMAGE_TYPES, isPhoto, messageOf, photoUrl, sendPhoto } from "../client";

type Job = { name: string; file: File; error: string };
export function PhotoLibrary({ siteId, items, canEdit }: { siteId: string; items: AssetView[]; canEdit: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState("");
  const [failed, setFailed] = useState<Job[]>([]);
  const [error, setError] = useState("");
  const upload = async (files: File[]) => {
    const bad: Job[] = [];
    setFailed([]);
    for (const [i, file] of files.entries()) {
      try {
        await sendPhoto(siteId, file, (p) => setProgress(`Ảnh ${i + 1}/${files.length}: ${Math.round(p * 100)}%`));
      } catch (e) {
        bad.push({ name: file.name, file, error: messageOf(e) });
      }
    }
    setProgress("");
    setFailed(bad);
    router.refresh();
  };
  return (
    <>
      {canEdit && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Button type="button" disabled={!!progress} onClick={() => input.current?.click()}>
            Tải ảnh lên
          </Button>
          <span role="status" className="text-sm text-muted">
            {progress || "JPG, PNG, WebP, AVIF, GIF — tối đa 20 MB mỗi ảnh. Ảnh chỉ công khai khi nằm trong bài đã xuất bản."}
          </span>
          <input ref={input} type="file" hidden multiple accept={IMAGE_TYPES} onChange={(e) => void upload([...(e.target.files ?? [])].filter(isPhoto))} />
        </div>
      )}
      {failed.length > 0 && (
        <div className="mb-4">
          <Alert>
            {failed.map((f) => (
              <p key={f.name}>
                {f.name}: {f.error}
              </p>
            ))}
            <button type="button" className="mt-1 font-semibold underline" onClick={() => void upload(failed.map((f) => f.file))}>
              Thử lại các ảnh này
            </button>
          </Alert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}
      {!items.length ? (
        <Card>
          <EmptyState>Chưa có ảnh nào.</EmptyState>
        </Card>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {items.map((a) => (
            <li key={a.id} className="overflow-hidden rounded-2xl border border-line bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- library photo, access checked by its route */}
              <img src={photoUrl(a.id, "sm")} alt={a.alt || a.filename} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              <div className="grid gap-2 p-3">
                <p className="truncate text-xs text-muted" title={a.filename}>
                  {a.filename} · {a.width}×{a.height}
                  {a.isPublic ? " · đang đăng" : ""}
                </p>
                <Input
                  defaultValue={a.alt}
                  disabled={!canEdit}
                  aria-label={`Mô tả ảnh ${a.filename}`}
                  placeholder="Mô tả ảnh (alt)"
                  onBlur={(e) => {
                    if (e.target.value.trim() !== a.alt) call("PATCH", `sites/${siteId}/media/${a.id}`, { alt: e.target.value }).then(() => setError(""), (x) => setError(messageOf(x)));
                  }}
                />
                {canEdit && (
                  <button
                    type="button"
                    className="justify-self-start text-sm text-rose-700 underline"
                    onClick={() => confirm(`Xóa ảnh ${a.filename}?`) && call("DELETE", `sites/${siteId}/media/${a.id}`).then(() => (setError(""), router.refresh()), (x) => setError(messageOf(x)))}
                  >
                    Xóa
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
