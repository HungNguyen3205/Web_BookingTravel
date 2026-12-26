"use client";
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import { useRef, useState, type ReactNode } from "react";
import { newSlotId, RATIOS, safeUrl, WIDTHS, type FigureAttrs, type GalleryItem } from "@/lib/blog/doc";
import { figureClass, itemClass } from "@/lib/blog/render";
import { photoUrl } from "../client";
import { removeSlot } from "./commands";
import { Icon, type IconName } from "./icons";
import { Cta, Figure, Gallery } from "./schema";
import { useAsset, useStudio, useUpload } from "./studio-context";

/** Photos, photo groups and contact buttons inside the editor. They use the class names of the public renderer, so what you see is what is published. */

/** A text field that writes to the document as you type, but never fights the keyboard (Vietnamese input methods compose letters). */
function Attr({ value, onChange, label, placeholder, className, multiline }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string; className?: string; multiline?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const Tag = multiline ? "textarea" : "input";
  return (
    <Tag
      aria-label={label}
      placeholder={placeholder}
      className={className}
      rows={multiline ? 1 : undefined}
      value={draft ?? value}
      onFocus={() => setDraft(value)}
      onBlur={() => setDraft(null)}
      onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setDraft(e.target.value);
        onChange(e.target.value);
      }}
      onKeyDown={(e: React.KeyboardEvent) => e.key === "Enter" && !e.nativeEvent.isComposing && (e.preventDefault(), (e.target as HTMLElement).blur())}
    />
  );
}

function Tool({ icon, label, onClick, active, text }: { icon?: IconName; label: string; onClick: () => void; active?: boolean; text?: string }) {
  return (
    <button type="button" className="bs-tool" title={label} aria-label={label} aria-pressed={active} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {icon && <Icon name={icon} size={18} />}
      {text}
    </button>
  );
}

/** One photo place: empty, uploading, failed, or showing its photo. */
function Photo({ item, className, onCaption, children, dragPos }: { item: GalleryItem; className: string; onCaption: (v: string) => void; children?: ReactNode; dragPos?: () => number | undefined }) {
  const studio = useStudio();
  const asset = useAsset(item.assetId);
  const task = useUpload(item.slotId);
  const busy = task && task.status !== "done" ? task : null;
  const src = busy ? busy.preview : item.assetId ? photoUrl(item.assetId) : null;
  return (
    <figure className={className} data-slot={item.slotId} data-asset={item.assetId ?? ""}>
      {src ? (
        <div className="bs-photo">
          {/* eslint-disable-next-line @next/next/no-img-element -- the article's own photo, sized by the brand stylesheet */}
          <img
            src={src}
            alt={item.alt}
            width={busy ? undefined : asset?.width}
            height={busy ? undefined : asset?.height}
            draggable={!!dragPos && studio.editable}
            onDragStart={(e) => {
              const pos = dragPos?.();
              if (pos !== undefined) studio.startDrag(e, pos);
            }}
          />
          {busy && (
            <div className="bs-busy" role="status">
              {busy.status === "failed" ? (
                <>
                  <b>Ảnh chưa tải lên được</b>
                  <span>{busy.error}</span>
                  <span className="bs-row">
                    <button type="button" className="bs-btn" onClick={() => studio.uploads.retry(item.slotId)}>
                      Thử lại
                    </button>
                    <button type="button" className="bs-btn bs-quiet" onClick={() => studio.uploads.cancel(item.slotId)}>
                      Hủy
                    </button>
                  </span>
                </>
              ) : (
                <>
                  <span>{busy.status === "waiting" ? "Đang chờ tải…" : busy.progress >= 1 ? "Đang xử lý ảnh…" : `Đang tải ${Math.round(busy.progress * 100)}%`}</span>
                  <progress max={1} value={busy.progress} aria-label="Tiến độ tải ảnh" />
                  <button type="button" className="bs-btn bs-quiet" onClick={() => studio.uploads.cancel(item.slotId)}>
                    Hủy
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <button type="button" className="bs-empty" disabled={!studio.editable} onClick={() => studio.choosePhoto(item.slotId, false)}>
          <Icon name="photo" size={28} />
          <b>Chọn ảnh cho vị trí này</b>
          {item.hint && <span>{item.hint}</span>}
        </button>
      )}
      {children}
      {(studio.editable || item.caption) && (
        <figcaption>
          <Attr label="Chú thích ảnh" placeholder={src ? "Thêm chú thích ảnh…" : "Chú thích (không bắt buộc)"} className="bs-caption" value={item.caption} onChange={onCaption} />
        </figcaption>
      )}
    </figure>
  );
}

/** Move, copy and delete: every object block has them as buttons, for touch screens and keyboards. */
function BlockTools({ pos }: { pos: () => number | undefined }) {
  const s = useStudio();
  const at = (fn: (p: number) => void) => () => {
    const p = pos();
    if (p !== undefined) fn(p);
  };
  return (
    <>
      <Tool icon="up" label="Chuyển lên trên" onClick={at((p) => s.move(p, -1))} />
      <Tool icon="down" label="Chuyển xuống dưới" onClick={at((p) => s.move(p, 1))} />
      <Tool icon="copy" label="Nhân đôi" onClick={at(s.duplicate)} />
      <Tool icon="trash" label="Xóa" onClick={at(s.remove)} />
    </>
  );
}

const ratioLabels: Record<string, string> = { auto: "Tỷ lệ gốc", "16:9": "Cắt 16:9", "4:3": "Cắt 4:3", "1:1": "Cắt vuông", "3:4": "Cắt dọc 3:4" };
const focusLabels: Record<string, string> = { center: "Lấy giữa", top: "Lấy phần trên", bottom: "Lấy phần dưới", left: "Lấy bên trái", right: "Lấy bên phải" };

function FigureView({ node, updateAttributes, selected, getPos, editor }: NodeViewProps) {
  const a = node.attrs as FigureAttrs;
  const studio = useStudio();
  const [inside, setInside] = useState(false);
  const show = studio.editable && (selected || inside);
  return (
    <NodeViewWrapper
      className={`bs-node ${show ? "is-on" : ""}`}
      onFocus={() => setInside(true)}
      onBlur={(e: React.FocusEvent) => !e.currentTarget.contains(e.relatedTarget as Node) && setInside(false)}
      onClick={(e: React.MouseEvent) => {
        const p = getPos();
        if (p === undefined) return;
        if (!selected) editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, p)));
        if ((e.target as HTMLElement).nodeName === "IMG") editor.view.focus();
      }}
    >
      <Photo item={a} className={figureClass(a)} onCaption={(caption) => updateAttributes({ caption })} dragPos={getPos}>
        {show && (
          <div className="bs-panel" role="toolbar" aria-label="Chỉnh ảnh">
            <div className="bs-tools">
              <Tool icon="swap" text={a.assetId ? "Đổi ảnh" : "Chọn ảnh"} label={a.assetId ? "Đổi ảnh, giữ nguyên vị trí" : "Chọn ảnh"} onClick={() => studio.choosePhoto(a.slotId, !!a.assetId)} />
              {(["left", "center", "right"] as const).map((v) => (
                <Tool key={v} icon={v} active={a.align === v} label={{ left: "Canh trái", center: "Canh giữa", right: "Canh phải" }[v]} onClick={() => updateAttributes({ align: v })} />
              ))}
              <select aria-label="Kích thước ảnh" value={a.width} onChange={(e) => updateAttributes({ width: Number(e.target.value) })}>
                {WIDTHS.map((w) => (
                  <option key={w} value={w}>
                    Rộng {w}%
                  </option>
                ))}
              </select>
              <select aria-label="Cắt ảnh" value={a.ratio} onChange={(e) => updateAttributes({ ratio: e.target.value })}>
                {RATIOS.map((r) => (
                  <option key={r} value={r}>
                    {ratioLabels[r]}
                  </option>
                ))}
              </select>
              {a.ratio !== "auto" && (
                <select aria-label="Phần ảnh giữ lại" value={a.fit === "contain" ? "contain" : a.focus} onChange={(e) => updateAttributes(e.target.value === "contain" ? { fit: "contain" } : { fit: "cover", focus: e.target.value })}>
                  {Object.entries(focusLabels).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                  <option value="contain">Không cắt, thêm nền</option>
                </select>
              )}
              <BlockTools pos={getPos} />
            </div>
            <label className="bs-alt">
              Mô tả ảnh (alt)
              <Attr label="Mô tả ảnh cho người khiếm thị và Google" placeholder="Ảnh chụp gì? Ví dụ: Cầu Rồng phun lửa buổi tối" value={a.alt} onChange={(alt) => updateAttributes({ alt })} />
            </label>
          </div>
        )}
      </Photo>
    </NodeViewWrapper>
  );
}

function GalleryView({ node, updateAttributes, selected, getPos, editor }: NodeViewProps) {
  const studio = useStudio();
  const items = node.attrs.items as GalleryItem[];
  const [inside, setInside] = useState(false);
  const show = studio.editable && (selected || inside);
  // read from the document, not from this render: a photo may have arrived meanwhile
  const change = (fn: (list: GalleryItem[]) => GalleryItem[]) => {
    const p = getPos();
    if (p !== undefined) updateAttributes({ items: fn(editor.state.doc.nodeAt(p)!.attrs.items) });
  };
  const patch = (slotId: string, p: Partial<GalleryItem>) => change((l) => l.map((i) => (i.slotId === slotId ? { ...i, ...p } : i)));
  const shift = (from: number, step: number) =>
    change((l) => {
      const next = [...l];
      const to = from + step;
      if (to < 0 || to >= next.length) return l;
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  return (
    <NodeViewWrapper className={`bs-node ${show ? "is-on" : ""}`} onFocus={() => setInside(true)} onBlur={(e: React.FocusEvent) => !e.currentTarget.contains(e.relatedTarget as Node) && setInside(false)}>
      {show && (
        <div className="bs-panel" role="toolbar" aria-label="Chỉnh nhóm ảnh">
          <div className="bs-tools">
            {[2, 3].map((n) => (
              <Tool key={n} text={`${n} cột`} label={`Xếp ${n} cột`} active={node.attrs.columns === n} onClick={() => updateAttributes({ columns: n })} />
            ))}
            <select aria-label="Tỷ lệ ảnh trong nhóm" value={node.attrs.ratio} onChange={(e) => updateAttributes({ ratio: e.target.value })}>
              {RATIOS.map((r) => (
                <option key={r} value={r}>
                  {ratioLabels[r]}
                </option>
              ))}
            </select>
            <Tool icon="plus" text="Thêm ô ảnh" label="Thêm ô ảnh" onClick={() => change((l) => [...l, { slotId: newSlotId(), assetId: null, hint: "", alt: "", caption: "" }])} />
            <BlockTools pos={getPos} />
          </div>
        </div>
      )}
      <div className={`dbs-gallery dbs-cols-${node.attrs.columns}`}>
        {items.map((item, i) => (
          <Photo key={item.slotId} item={item} className={itemClass(node.attrs)} onCaption={(caption) => patch(item.slotId, { caption })}>
            {show && (
              <div className="bs-item">
                <Tool icon="back" label={`Đưa ảnh ${i + 1} ra trước`} onClick={() => shift(i, -1)} />
                <Tool icon="swap" label={item.assetId ? "Đổi ảnh này" : "Chọn ảnh"} onClick={() => studio.choosePhoto(item.slotId, !!item.assetId)} />
                <Tool icon="trash" label={`Xóa ảnh ${i + 1}`} onClick={() => editor.commands.command(({ tr }) => removeSlot(tr, item.slotId))} />
                <Attr label={`Mô tả ảnh ${i + 1} (alt)`} placeholder="Mô tả ảnh (alt)" value={item.alt} onChange={(alt) => patch(item.slotId, { alt })} />
              </div>
            )}
          </Photo>
        ))}
      </div>
    </NodeViewWrapper>
  );
}

function CtaView({ node, updateAttributes, selected, getPos }: NodeViewProps) {
  const { editable } = useStudio();
  const a = node.attrs as { label: string; url: string; note: string; align: string };
  const box = useRef<HTMLDivElement>(null);
  const [inside, setInside] = useState(false);
  const bad = !!a.url && !safeUrl(a.url);
  const missing = !a.label || !a.url || bad;
  return (
    <NodeViewWrapper className="bs-node" onFocus={() => setInside(true)} onBlur={(e: React.FocusEvent) => !e.currentTarget.contains(e.relatedTarget as Node) && setInside(false)}>
      <div ref={box} className={`dbs-cta dbs-ta-${a.align}`}>
        {a.note && <p>{a.note}</p>}
        <span className="dbs-btn">{a.label || "Chữ trên nút"}</span>
        {editable && missing && <span className="bs-warn">{bad ? "Đường dẫn chưa đúng — dùng https://…, tel:… hoặc mailto:…" : "Bấm vào đây để nhập chữ trên nút và đường dẫn"}</span>}
      </div>
      {editable && (selected || inside) && (
        <div className="bs-panel bs-form">
          <label>
            Lời mời
            <Attr label="Lời mời phía trên nút" placeholder="Ví dụ: Cần tư vấn lịch trình?" value={a.note} onChange={(note) => updateAttributes({ note })} />
          </label>
          <label>
            Chữ trên nút
            <Attr label="Chữ trên nút" placeholder="Ví dụ: Liên hệ ngay" value={a.label} onChange={(label) => updateAttributes({ label })} />
          </label>
          <label>
            Đường dẫn
            <Attr label="Đường dẫn của nút" placeholder="https://… hoặc tel:09…" value={a.url} onChange={(url) => updateAttributes({ url: url.trim() })} />
          </label>
          <div className="bs-tools">
            {(["left", "center", "right"] as const).map((v) => (
              <Tool key={v} icon={v} active={a.align === v} label={{ left: "Canh trái", center: "Canh giữa", right: "Canh phải" }[v]} onClick={() => updateAttributes({ align: v })} />
            ))}
            <BlockTools pos={getPos} />
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
}

/** Typing in a caption or pressing a button inside a block is not typing in the article; drags are ours (see canvas.tsx). */
const stopEvent = ({ event }: { event: Event }) => {
  if (/^drag|^drop/.test(event.type)) return true;
  const t = event.target as HTMLElement;
  // ProseMirror would cancel the press, and with it the browser's drag of the photo; a click still selects it (onClick)
  if (event.type === "mousedown" && t.closest?.('img[draggable="true"]')) return true;
  return !!t.closest?.("input,textarea,select,button,label");
};
export const FigureNode = Figure.extend({ addNodeView: () => ReactNodeViewRenderer(FigureView, { stopEvent }) }) as typeof Figure;
export const GalleryNode = Gallery.extend({ addNodeView: () => ReactNodeViewRenderer(GalleryView, { stopEvent }) }) as typeof Gallery;
export const CtaNode = Cta.extend({ addNodeView: () => ReactNodeViewRenderer(CtaView, { stopEvent }) }) as typeof Cta;
