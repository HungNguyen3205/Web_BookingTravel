"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/admin/ui";
import { mediaIdOf } from "@/lib/library-tags";
import { imgPath } from "@/lib/media-url";

/** URL of the full-size copy of a stored photo path (never the ≤ 760px preview), for editing. */
export const fullSizeSrc = (path: string) => imgPath(path).replace(/\.sm\.webp$/, ".webp");

/**
 * Stores an edited photo through /api/admin/upload and answers with its /media path. `original` = the path it was
 * cut from: the copy then keeps that photo's name, alt texts, credit and tags in Kho ảnh & video.
 */
export async function uploadEdited(file: File, { label, original }: { label?: string; original?: string } = {}) {
  const data = new FormData();
  data.set("kind", "image");
  data.set("file", file);
  if (label) data.set("label", label);
  const from = original ? mediaIdOf(imgPath(original)) : null;
  if (from) data.set("from", from);
  const res = await fetch("/api/admin/upload", { method: "POST", body: data });
  const json = await res.json().catch(() => ({ error: res.status === 413 ? "File quá lớn so với giới hạn của máy chủ." : "Lỗi máy chủ." }));
  if (!res.ok || typeof json.path !== "string") throw new Error(json.error ?? "Không lưu được ảnh.");
  return { path: json.path as string, id: json.id as string };
}

/** Crop box in the rotated image, as fractions (0…1) of its width and height. */
type Box = { x: number; y: number; w: number; h: number };
type Handle = "move" | "nw" | "ne" | "sw" | "se";

const ASPECTS: [string, number | null][] = [
  ["Tự do", null],
  ["4:3", 4 / 3],
  ["3:2", 3 / 2],
  ["16:9", 16 / 9],
  ["1:1", 1],
  ["9:16", 9 / 16],
];
const MIN = 0.04; // smallest crop side, as a fraction of the image
const MAX_OUT = 3000; // longest side of the saved photo (the server keeps ≤ 2000px anyway)
const PREVIEW = 1600; // longest side of the on-screen canvas

/** The largest box of `ratio` (width / height, in pixels) centred in a W×H image; null ratio = the whole image. */
function fitBox(ratio: number | null, W: number, H: number): Box {
  if (!ratio) return { x: 0, y: 0, w: 1, h: 1 };
  let w = W;
  let h = W / ratio;
  if (h > H) {
    h = H;
    w = H * ratio;
  }
  return { x: (1 - w / W) / 2, y: (1 - h / H) / 2, w: w / W, h: h / H };
}

/** Draws `img` turned by `rot` degrees (multiple of 90) and optionally mirrored, filling a W×H area at the origin. */
function drawTurned(ctx: CanvasRenderingContext2D, img: HTMLImageElement, rot: number, flip: boolean, W: number, H: number) {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
}

/**
 * Modal photo editor: crop (free or a fixed ratio), rotate, mirror and adjust brightness / contrast / colour.
 * Works entirely in the browser; `onSave` receives the result as a JPEG file ready to upload.
 */
export function ImageEditor({
  src,
  name = "photo",
  initialAspect = null,
  onCancel,
  onSave,
  onSkip,
  busy,
  error,
}: {
  src: string;
  name?: string;
  initialAspect?: number | null;
  onCancel: () => void;
  onSave: (file: File) => void;
  /** for a photo just chosen on the computer: upload it as it is */
  onSkip?: () => void;
  busy?: boolean;
  /** a problem saving (shown in the editor, which stays open) */
  error?: string | null;
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rot, setRot] = useState(0);
  const [flip, setFlip] = useState(false);
  const [aspect, setAspect] = useState<number | null>(initialAspect);
  const [box, setBox] = useState<Box>({ x: 0, y: 0, w: 1, h: 1 });
  const [bright, setBright] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [sat, setSat] = useState(100);
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ handle: Handle; px: number; py: number; start: Box } | null>(null);

  const W = img ? (rot % 180 ? img.naturalHeight : img.naturalWidth) : 1;
  const H = img ? (rot % 180 ? img.naturalWidth : img.naturalHeight) : 1;
  const filter = `brightness(${bright}%) contrast(${contrast}%) saturate(${sat}%)`;

  // load the photo
  useEffect(() => {
    let alive = true;
    const el = new Image();
    el.decoding = "async";
    el.onload = () => {
      if (!alive) return;
      setImg(el);
      setBox(fitBox(initialAspect, el.naturalWidth, el.naturalHeight));
    };
    el.onerror = () => alive && setLoadError("Không mở được ảnh này để chỉnh sửa.");
    el.src = src;
    return () => {
      alive = false;
    };
  }, [src, initialAspect]);

  // draw the turned photo on the preview canvas
  useEffect(() => {
    const c = canvasRef.current;
    if (!img || !c) return;
    const s = Math.min(1, PREVIEW / Math.max(W, H));
    c.width = Math.round(W * s);
    c.height = Math.round(H * s);
    const ctx = c.getContext("2d")!;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    drawTurned(ctx, img, rot, flip, W, H);
  }, [img, rot, flip, W, H]);

  // Esc closes this editor only (not a dialog it was opened from); the page behind does not scroll
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      e.preventDefault();
      onCancel();
    };
    window.addEventListener("keydown", onKey, true);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = overflow;
    };
  }, [onCancel]);

  const chooseAspect = (r: number | null) => {
    setAspect(r);
    setBox(fitBox(r, W, H));
  };

  const turn = (deg: number) => {
    const next = (rot + deg + 360) % 360;
    setRot(next);
    if (img) {
      const [w, h] = next % 180 ? [img.naturalHeight, img.naturalWidth] : [img.naturalWidth, img.naturalHeight];
      setBox(fitBox(aspect, w, h));
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const handle = ((e.target as HTMLElement).dataset.handle ?? "move") as Handle;
    e.preventDefault();
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { handle, px: e.clientX, py: e.clientY, start: box };
  };

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const d = drag.current;
      const stage = stageRef.current;
      if (!d || !stage) return;
      const r = stage.getBoundingClientRect();
      const dx = (e.clientX - d.px) / r.width;
      const dy = (e.clientY - d.py) / r.height;
      const s = d.start;
      if (d.handle === "move") {
        setBox({ ...s, x: Math.min(Math.max(0, s.x + dx), 1 - s.w), y: Math.min(Math.max(0, s.y + dy), 1 - s.h) });
        return;
      }
      // the opposite corner stays put
      const west = d.handle.endsWith("w");
      const north = d.handle.startsWith("n");
      const ax = west ? s.x + s.w : s.x;
      const ay = north ? s.y + s.h : s.y;
      const cx = Math.min(Math.max(0, (west ? s.x : s.x + s.w) + dx), 1);
      const cy = Math.min(Math.max(0, (north ? s.y : s.y + s.h) + dy), 1);
      let w = Math.max(MIN, west ? ax - cx : cx - ax);
      let h = Math.max(MIN, north ? ay - cy : cy - ay);
      w = Math.min(w, west ? ax : 1 - ax);
      h = Math.min(h, north ? ay : 1 - ay);
      if (aspect) {
        // shrink the longer side so the box keeps the ratio (in pixels)
        if ((w * W) / (h * H) > aspect) w = (h * H * aspect) / W;
        else h = (w * W) / aspect / H;
      }
      setBox({ x: west ? ax - w : ax, y: north ? ay - h : ay, w, h });
    },
    [aspect, W, H],
  );

  const endDrag = () => {
    drag.current = null;
  };

  const outW = Math.max(1, Math.round(box.w * W));
  const outH = Math.max(1, Math.round(box.h * H));
  const scale = Math.min(1, MAX_OUT / Math.max(outW, outH));

  async function save() {
    if (!img) return;
    setSaving(true);
    try {
      const c = document.createElement("canvas");
      c.width = Math.round(outW * scale);
      c.height = Math.round(outH * scale);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff"; // transparent PNGs become white, not black, in a JPEG
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.imageSmoothingQuality = "high";
      ctx.filter = filter;
      ctx.setTransform(scale, 0, 0, scale, -box.x * W * scale, -box.y * H * scale);
      drawTurned(ctx, img, rot, flip, W, H);
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.92));
      if (!blob) throw new Error("Không tạo được ảnh.");
      onSave(new File([blob], `${name.replace(/\.[a-z0-9]+$/i, "") || "photo"}-edited.jpg`, { type: "image/jpeg" }));
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const reset = () => {
    setRot(0);
    setFlip(false);
    setBright(100);
    setContrast(100);
    setSat(100);
    if (img) setBox(fitBox(aspect, img.naturalWidth, img.naturalHeight));
  };

  const pct = (n: number) => `${n * 100}%`;
  const corner = "absolute h-4 w-4 rounded-sm border-2 border-white bg-[#0b1e3a] touch-none";
  const slider = (label: string, value: number, set: (n: number) => void) => (
    <label className="flex flex-col gap-1 text-xs text-muted">
      <span className="flex justify-between">
        {label}
        <b className="font-medium text-ink">{value}%</b>
      </span>
      <input type="range" min={50} max={150} value={value} onChange={(e) => set(Number(e.target.value))} onDoubleClick={() => set(100)} className="accent-[#0b1e3a]" />
    </label>
  );
  const working = busy || saving;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label="Chỉnh sửa ảnh" onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
      <div className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="font-semibold text-ink">Chỉnh sửa & cắt ảnh</h2>
          <button type="button" onClick={onCancel} className="rounded-lg px-2 text-2xl leading-none text-muted hover:text-ink" aria-label="Đóng">
            ×
          </button>
        </div>

        <div className="grid min-h-0 flex-1 gap-4 overflow-auto p-4 lg:grid-cols-[1fr_250px]">
          <div className="flex min-h-[200px] items-center justify-center rounded-xl bg-slate-900 p-3">
            {loadError && !img ? (
              <p className="text-sm text-rose-200">{loadError}</p>
            ) : !img ? (
              <p className="text-sm text-slate-300">Đang mở ảnh…</p>
            ) : (
              <div ref={stageRef} className="relative inline-block touch-none select-none overflow-hidden leading-none">
                <canvas ref={canvasRef} className="block h-auto max-h-[62vh] w-auto max-w-full" style={{ filter }} />
                <div
                  className="absolute cursor-move border border-white/90"
                  style={{ left: pct(box.x), top: pct(box.y), width: pct(box.w), height: pct(box.h), boxShadow: "0 0 0 9999px rgba(0,0,0,.55)" }}
                  onPointerDown={onPointerDown}
                >
                  {/* rule of thirds */}
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                    {Array.from({ length: 9 }, (_, i) => (
                      <div key={i} className="border-[0.5px] border-white/30" />
                    ))}
                  </div>
                  <span className={`${corner} -left-2 -top-2 cursor-nwse-resize`} data-handle="nw" />
                  <span className={`${corner} -right-2 -top-2 cursor-nesw-resize`} data-handle="ne" />
                  <span className={`${corner} -bottom-2 -left-2 cursor-nesw-resize`} data-handle="sw" />
                  <span className={`${corner} -bottom-2 -right-2 cursor-nwse-resize`} data-handle="se" />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 text-sm">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Khung cắt</p>
              <div className="grid grid-cols-3 gap-1.5">
                {ASPECTS.map(([label, r]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => chooseAspect(r)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium ${aspect === r ? "border-[#0b1e3a] bg-[#0b1e3a] text-white" : "border-line text-ink hover:border-[#0b1e3a]"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Kéo khung để di chuyển, kéo 4 góc để đổi cỡ.</p>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Xoay & lật</p>
              <div className="grid grid-cols-3 gap-1.5">
                <button type="button" onClick={() => turn(-90)} className="rounded-lg border border-line px-2 py-1.5 text-xs hover:border-[#0b1e3a]" title="Xoay trái 90°">
                  ⟲ Trái
                </button>
                <button type="button" onClick={() => turn(90)} className="rounded-lg border border-line px-2 py-1.5 text-xs hover:border-[#0b1e3a]" title="Xoay phải 90°">
                  ⟳ Phải
                </button>
                <button type="button" onClick={() => setFlip((f) => !f)} className={`rounded-lg border px-2 py-1.5 text-xs ${flip ? "border-[#0b1e3a] bg-[#0b1e3a] text-white" : "border-line hover:border-[#0b1e3a]"}`} title="Lật ngang">
                  ⇋ Lật
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Màu sắc</p>
              {slider("Độ sáng", bright, setBright)}
              {slider("Tương phản", contrast, setContrast)}
              {slider("Độ đậm màu", sat, setSat)}
            </div>

            <p className="text-xs text-muted">
              Kích thước sau khi cắt: <b className="text-ink">{Math.round(outW * scale)} × {Math.round(outH * scale)}px</b>
              {outW * scale < 1200 && outW * scale > 1 && <span className="mt-1 block text-amber-700">Ảnh hơi nhỏ, có thể bị mờ trên màn hình lớn.</span>}
            </p>
            {loadError && img && <p className="text-xs text-rose-700">{loadError}</p>}
            <button type="button" onClick={reset} className="self-start text-xs font-medium text-muted underline hover:text-ink">
              Đặt lại như ban đầu
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
          {error && <p className="mr-auto text-sm text-rose-700">{error}</p>}
          <Button type="button" variant="ghost" onClick={onCancel} disabled={working}>
            Hủy
          </Button>
          {onSkip && (
            <Button type="button" variant="secondary" onClick={onSkip} disabled={working}>
              Dùng ảnh gốc
            </Button>
          )}
          <Button type="button" onClick={save} disabled={!img || working}>
            {working ? "Đang lưu…" : "Lưu ảnh"}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
