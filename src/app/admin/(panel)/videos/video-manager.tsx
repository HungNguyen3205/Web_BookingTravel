"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { LibraryPickerButton } from "@/components/admin/media-library";
import { Alert, Badge, Button, Card, LinkButton } from "@/components/admin/ui";
import { imgPath } from "@/lib/media-url";
import { addVideos, removeVideos, reorderVideos, setVideoActive } from "./actions";

export type VideoRow = { id: string; src: string | null; youtube: string | null; facebook: string | null; poster: string | null; titleVi: string; title: string; active: boolean };

const MAX_VIDEO_MB = 60;

/** One file → /api/admin/upload, with upload progress (fetch cannot report it). Answers the stored "/media/…" path. */
function uploadVideo(file: File, onProgress: (pct: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const data = new FormData();
    data.set("kind", "video");
    data.set("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let json: { path?: string; error?: string } = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = { error: xhr.status === 413 ? "file quá lớn so với giới hạn của máy chủ" : "lỗi máy chủ" };
      }
      if (xhr.status >= 200 && xhr.status < 300 && json.path) resolve(json.path);
      else reject(new Error(json.error ?? "không tải được"));
    };
    xhr.onerror = () => reject(new Error("mất kết nối"));
    xhr.send(data);
  });
}

/**
 * Admin → Video: upload many clips at once (no caption needed), then put them in order for the website —
 * drag a card, or use the arrows. Every change of order is saved at once.
 */
export function VideoManager({ rows }: { rows: VideoRow[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [order, setOrder] = useState(rows);
  // a server refresh (after adding / removing) brings a new list
  const [prevRows, setPrevRows] = useState(rows);
  if (prevRows !== rows) {
    setPrevRows(rows);
    setOrder(rows);
  }
  const [progress, setProgress] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
  const [pending, startTransition] = useTransition();

  function save(next: VideoRow[]) {
    setOrder(next);
    startTransition(async () => {
      const r = await reorderVideos(next.map((v) => v.id));
      setMsg({ ok: !!r.ok, text: r.message ?? "" });
    });
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [v] = next.splice(from, 1);
    next.splice(to, 0, v);
    save(next);
  }

  function add(paths: string[], failed: string[] = []) {
    if (!paths.length) {
      setProgress(null);
      if (failed.length) setMsg({ ok: false, text: `Không tải được: ${failed.join("; ")}` });
      return;
    }
    setProgress("Đang thêm vào danh sách…");
    startTransition(async () => {
      const r = await addVideos(paths);
      setProgress(null);
      setMsg({ ok: !!r.ok && !failed.length, text: `${r.message ?? ""}${failed.length ? ` Không tải được: ${failed.join("; ")}.` : ""}` });
    });
  }

  async function upload(files: File[]) {
    const videos = files.filter((f) => /^video\/(mp4|webm)$/.test(f.type));
    const failed = files.filter((f) => !videos.includes(f)).map((f) => `${f.name}: chỉ nhận MP4 / WebM (video iPhone .mov hãy xuất sang MP4)`);
    const ok: File[] = [];
    for (const f of videos) {
      if (f.size > MAX_VIDEO_MB * 1024 * 1024) failed.push(`${f.name}: quá ${MAX_VIDEO_MB} MB — video dài hãy đăng YouTube / Facebook rồi dán link`);
      else ok.push(f);
    }
    setMsg(null);
    const paths: string[] = [];
    for (const [i, f] of ok.entries()) {
      try {
        paths.push(await uploadVideo(f, (pct) => setProgress(`Đang tải ${i + 1} / ${ok.length}: ${f.name} — ${pct}%`)));
      } catch (e) {
        failed.push(`${f.name}: ${(e as Error).message}`);
      }
    }
    if (input.current) input.current.value = "";
    add(paths, failed);
  }

  function toggle(v: VideoRow) {
    setOrder(order.map((x) => (x.id === v.id ? { ...x, active: !v.active } : x)));
    startTransition(async () => {
      const r = await setVideoActive(v.id, !v.active);
      setMsg({ ok: !!r.ok, text: r.message ?? "" });
    });
  }
  function remove(ids: string[]) {
    if (!ids.length || !confirm(ids.length === 1 ? "Gỡ video này khỏi website? (File vẫn còn trong Kho ảnh & video)" : `Gỡ ${ids.length} video khỏi website? (File vẫn còn trong Kho)`)) return;
    setOrder(order.filter((v) => !ids.includes(v.id)));
    setSelected(new Set());
    startTransition(async () => {
      const r = await removeVideos(ids);
      setMsg({ ok: !!r.ok, text: r.message ?? "" });
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card title="Thêm video">
        <div
          className={`flex flex-wrap items-center gap-3 p-5 transition-colors ${dropping ? "bg-[#fbf3e0]" : ""}`}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("Files")) {
              e.preventDefault();
              setDropping(true);
            }
          }}
          onDragLeave={() => setDropping(false)}
          onDrop={(e) => {
            if (!e.dataTransfer.files.length) return;
            e.preventDefault();
            setDropping(false);
            upload([...e.dataTransfer.files]);
          }}
        >
          <input ref={input} type="file" multiple accept="video/mp4,video/webm" className="hidden" onChange={(e) => upload([...(e.target.files ?? [])])} />
          <Button type="button" disabled={!!progress} onClick={() => input.current?.click()}>
            {progress ?? "⬆ Tải nhiều video lên"}
          </Button>
          <LibraryPickerButton accept="video" multiple disabled={!!progress} onPick={(paths) => add(paths)} />
          <LinkButton href="/admin/videos/new" variant="ghost">
            + Thêm từ link YouTube / Facebook
          </LinkButton>
          <p className="basis-full text-xs text-muted">
            Chọn nhiều file một lúc hoặc kéo thả vào đây — không cần nhập chú thích. MP4 / WebM, tối đa {MAX_VIDEO_MB} MB mỗi file (nên là clip dọc ngắn). Video mới nằm đầu danh sách.
          </p>
          {msg && (
            <div className="basis-full">
              <Alert tone={msg.ok ? "green" : "amber"}>{msg.text}</Alert>
            </div>
          )}
        </div>
      </Card>

      <Card
        title={`Thứ tự trên website — ${order.length} video${pending ? " · đang lưu…" : ""}`}
        actions={
          selected.size > 0 ? (
            <div className="flex gap-2">
              <Button type="button" variant="danger" onClick={() => remove([...selected])}>
                Gỡ {selected.size} video
              </Button>
              <Button type="button" variant="ghost" onClick={() => setSelected(new Set())}>
                Bỏ chọn
              </Button>
            </div>
          ) : undefined
        }
      >
        {order.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted">Chưa có video nào. Bấm “Tải nhiều video lên” để bắt đầu.</p>
        ) : (
          <>
            <p className="px-5 pt-4 text-xs text-muted">Kéo thả một video để đổi chỗ, hoặc dùng các nút mũi tên. Video số 1 hiện đầu tiên trên trang chủ. Thứ tự được lưu ngay.</p>
            <ol className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {order.map((v, i) => {
                const poster = v.poster ? imgPath(v.poster) : v.youtube ? `https://i.ytimg.com/vi/${v.youtube}/hqdefault.jpg` : null;
                const title = v.titleVi || v.title;
                return (
                  <li
                    key={v.id}
                    draggable
                    onDragStart={(e) => {
                      setDragId(v.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => setDragId(null)}
                    onDragOver={(e) => {
                      if (dragId && dragId !== v.id) e.preventDefault();
                    }}
                    onDrop={(e) => {
                      if (!dragId) return;
                      e.preventDefault();
                      e.stopPropagation();
                      move(
                        order.findIndex((x) => x.id === dragId),
                        i,
                      );
                      setDragId(null);
                    }}
                    className={`group relative flex cursor-grab flex-col overflow-hidden rounded-2xl border bg-white transition active:cursor-grabbing ${
                      dragId === v.id ? "opacity-40" : ""
                    } ${selected.has(v.id) ? "border-gold ring-2 ring-gold/60" : "border-line"}`}
                  >
                    <div className="relative aspect-[9/14] bg-night/90">
                      {poster ? (
                        // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail
                        <img src={poster} alt="" loading="lazy" draggable={false} className={`h-full w-full object-cover ${v.active ? "" : "opacity-40"}`} />
                      ) : v.src ? (
                        <video src={`${v.src}#t=0.5`} muted playsInline preload="metadata" className={`pointer-events-none h-full w-full object-cover ${v.active ? "" : "opacity-40"}`} />
                      ) : null}
                      <span className="absolute left-2 top-2 grid h-7 min-w-7 place-items-center rounded-full bg-gold-light px-2 text-sm font-bold text-night shadow">{i + 1}</span>
                      <label className="absolute right-2 top-2 grid h-7 w-7 cursor-pointer place-items-center rounded-lg bg-white/90 shadow" title="Chọn">
                        <input
                          type="checkbox"
                          checked={selected.has(v.id)}
                          onChange={() =>
                            setSelected((prev) => {
                              const next = new Set(prev);
                              if (next.has(v.id)) next.delete(v.id);
                              else next.add(v.id);
                              return next;
                            })
                          }
                          className="h-4 w-4 accent-[#0b1e3a]"
                          aria-label={`Chọn video ${i + 1}`}
                        />
                      </label>
                      <span className="absolute bottom-2 left-2 flex flex-col items-start gap-1">
                        {!v.src && <Badge tone={v.youtube ? "red" : "blue"}>{v.youtube ? "YouTube" : "Facebook"}</Badge>}
                        {!v.active && <Badge>Đang ẩn</Badge>}
                      </span>
                    </div>
                    <span className={`truncate px-2.5 pt-2 text-xs ${title ? "text-ink" : "italic text-muted"}`}>{title || "Không có chú thích"}</span>
                    <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 px-1.5 py-1.5 text-sm">
                      <span className="flex">
                        <IconButton label="Lên đầu" disabled={i === 0} onClick={() => move(i, 0)}>
                          ⇤
                        </IconButton>
                        <IconButton label="Lên trước" disabled={i === 0} onClick={() => move(i, i - 1)}>
                          ←
                        </IconButton>
                        <IconButton label="Ra sau" disabled={i === order.length - 1} onClick={() => move(i, i + 1)}>
                          →
                        </IconButton>
                        <IconButton label="Xuống cuối" disabled={i === order.length - 1} onClick={() => move(i, order.length - 1)}>
                          ⇥
                        </IconButton>
                      </span>
                      <span className="flex">
                        <IconButton label={v.active ? "Ẩn khỏi website" : "Hiện trên website"} onClick={() => toggle(v)}>
                          {v.active ? "👁" : "🚫"}
                        </IconButton>
                        <Link href={`/admin/videos/${v.id}`} className="rounded-md px-1.5 py-0.5 text-muted hover:bg-ivory hover:text-ink" title="Sửa chú thích, ảnh bìa, tour">
                          ✎
                        </Link>
                        <IconButton label="Gỡ khỏi website" onClick={() => remove([v.id])} danger>
                          ✕
                        </IconButton>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </Card>
    </div>
  );
}

function IconButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-md px-1.5 py-0.5 hover:bg-ivory disabled:opacity-25 ${danger ? "text-rose-700" : "text-muted hover:text-ink"}`}
    >
      {children}
    </button>
  );
}
