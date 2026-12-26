"use client";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { isPhoto } from "../client";
import { gaps, moveBlock, withNewSlots } from "./commands";
import { Icon } from "./icons";
import { INSERT_ITEMS, putBlocks, searchItems, type InsertItem } from "./insert-items";
import { bookmarks, setBookmarks } from "./plugins";

/** Actions on whole blocks. All take explicit positions. */
export function blockActions(editor: Editor) {
  const top = (pos: number) => {
    const $p = editor.state.doc.resolve(pos);
    return $p.depth ? $p.before(1) : pos;
  };
  return {
    /** the top-level block holding the cursor */
    current: () => {
      const { selection, doc } = editor.state;
      const at = selection instanceof NodeSelection && selection.$from.depth === 0 ? selection.from : selection.$from.depth ? selection.$from.before(1) : 0;
      return doc.nodeAt(at) ? at : null;
    },
    move: (pos: number, step: -1 | 1) => {
      const { tr, doc } = editor.state;
      const $pos = doc.resolve(pos);
      const node = doc.nodeAt(pos);
      if (!node) return;
      const i = $pos.index();
      const other = $pos.parent.maybeChild(i + step);
      // a photo inside a note or a table cell that reaches the edge steps out of it
      const to = other ? (step < 0 ? pos - other.nodeSize : pos + node.nodeSize + other.nodeSize) : $pos.depth ? (step < 0 ? $pos.before(1) : $pos.after(1)) : null;
      if (to === null) return;
      if ($pos.depth && other && !$pos.parent.canReplaceWith(i + (step < 0 ? step : step + 1), i + (step < 0 ? step : step + 1), node.type)) return;
      const at = moveBlock(tr, pos, to);
      if (at === null) return;
      if (NodeSelection.isSelectable(node)) tr.setSelection(NodeSelection.create(tr.doc, at));
      editor.view.dispatch(tr.scrollIntoView());
    },
    moveTo: (pos: number, to: number) => {
      const { tr, doc } = editor.state;
      const node = doc.nodeAt(pos);
      const at = node && moveBlock(tr, pos, to);
      if (at === null || at === undefined) return;
      if (NodeSelection.isSelectable(node!)) tr.setSelection(NodeSelection.create(tr.doc, at));
      editor.view.dispatch(tr);
    },
    duplicate: (pos: number) => {
      const { tr, doc } = editor.state;
      const node = doc.nodeAt(pos);
      if (node) editor.view.dispatch(tr.insert(pos + node.nodeSize, withNewSlots(node)).scrollIntoView());
    },
    remove: (pos: number) => {
      const { tr, doc } = editor.state;
      const node = doc.nodeAt(pos);
      if (node) editor.view.dispatch(tr.delete(pos, pos + node.nodeSize));
    },
    setTone: (pos: number, tone: string) => editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, "tone", tone)),
    top,
  };
}

type Box = { pos: number; top: number; bottom: number; left: number; width: number };

/** Pop-up list with full keyboard control. */
export function InsertMenu({ items, active, onPick, onClose, style, label = "Thêm nội dung" }: { items: InsertItem[]; active?: number; onPick: (i: InsertItem) => void; onClose: () => void; style?: React.CSSProperties; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const own = active === undefined;
  useEffect(() => {
    if (own) box.current?.querySelector("button")?.focus();
  }, [own]);
  useEffect(() => {
    box.current?.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
  }, [active]);
  useEffect(() => {
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && onClose();
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [onClose]);
  return (
    <div
      ref={box}
      role="menu"
      aria-label={label}
      className="bs-menu"
      style={style}
      onKeyDown={(e) => {
        if (e.key === "Escape") return e.stopPropagation(), onClose();
        const list = [...box.current!.querySelectorAll("button")];
        const i = list.indexOf(document.activeElement as HTMLButtonElement);
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
      }}
    >
      {items.map((it, i) => (
        <button key={it.key} type="button" role="menuitem" className={i === active ? "is-active" : ""} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(it)}>
          <Icon name={it.icon} />
          <span>
            <b>{it.label}</b>
            <small>{it.hint}</small>
          </span>
        </button>
      ))}
      {!items.length && <p>Không có mục phù hợp</p>}
    </div>
  );
}

/**
 * The writing surface: the editor plus what floats over it — "+" between blocks, the grip of a block, the "/" menu,
 * and drag-and-drop that always lands in a gap between two blocks (orange line).
 */
export function Canvas({
  editor,
  editable,
  picking,
  onGap,
  onPhotoAt,
  onDropFiles,
  children,
}: {
  editor: Editor;
  editable: boolean;
  /** the person is choosing where something goes: every gap is offered */
  picking: string | null;
  onGap: (pos: number) => void;
  onPhotoAt: (pos: number, clear?: { from: number; to: number }) => void;
  onDropFiles: (files: File[], pos: number) => void;
  children: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ pos: number; top: number } | null>(null);
  const [blockMenu, setBlockMenu] = useState<{ pos: number; top: number } | null>(null);
  const [slash, setSlash] = useState<{ from: number; to: number; q: string; top: number; left: number } | null>(null);
  const [pick, setPick] = useState(0);
  const closed = useRef(-1);
  const act = blockActions(editor);

  const measure = useCallback(() => {
    const root = wrap.current;
    if (!root || editor.isDestroyed) return;
    const base = root.getBoundingClientRect();
    const out: Box[] = [];
    editor.state.doc.forEach((_n, pos) => {
      const el = editor.view.nodeDOM(pos) as HTMLElement | null;
      if (!el?.getBoundingClientRect) return;
      const r = el.getBoundingClientRect();
      out.push({ pos, top: r.top - base.top, bottom: r.bottom - base.top, left: r.left - base.left, width: r.width });
    });
    setBoxes((old) => (JSON.stringify(old) === JSON.stringify(out) ? old : out));
  }, [editor]);

  useLayoutEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (editor.isDestroyed) return;
        measure();
        setCursor(blockActions(editor).current());
        // "/" at the start of an empty line opens the menu
        const { selection } = editor.state;
        const { $from } = selection;
        const typed = selection.empty && $from.parent.type.name === "paragraph" ? $from.parent.textBetween(0, $from.parentOffset) : "";
        const m = /^\/([\p{L}\p{N} ]{0,20})$/u.exec(typed);
        if (!m) closed.current = -1;
        if (m && editable && editor.view.hasFocus() && closed.current !== $from.start()) {
          const c = editor.view.coordsAtPos($from.pos);
          const base = wrap.current!.getBoundingClientRect();
          setSlash({ from: $from.start(), to: $from.pos, q: m[1], top: c.bottom - base.top + 6, left: Math.max(0, Math.min(c.left - base.left, base.width - 290)) });
        } else setSlash(null);
      });
    };
    update();
    editor.on("transaction", update);
    editor.on("focus", update);
    const watch = new ResizeObserver(update);
    watch.observe(editor.view.dom);
    return () => {
      cancelAnimationFrame(frame);
      editor.off("transaction", update);
      editor.off("focus", update);
      watch.disconnect();
    };
  }, [editor, editable, measure]);

  const found = slash ? searchItems(slash.q) : [];
  const chosen = Math.min(pick, Math.max(0, found.length - 1));
  const run = (item: InsertItem, pos: number, clear?: { from: number; to: number }) => {
    setMenu(null);
    setSlash(null);
    if (item.photo) onPhotoAt(pos, clear);
    else putBlocks(editor, pos, item.blocks!(), clear);
  };

  /** the gap between blocks nearest to a height on screen */
  const gapAt = (clientY: number) => {
    const y = clientY - wrap.current!.getBoundingClientRect().top;
    const below = boxes.find((b) => y < (b.top + b.bottom) / 2);
    return below ? below.pos : gaps(editor.state.doc).at(-1)!;
  };
  const ours = (e: React.DragEvent) => bookmarks(editor.state).drag !== null || [...e.dataTransfer.types].includes("Files");
  const stopDrag = useCallback(() => {
    if (editor.isDestroyed) return;
    const b = bookmarks(editor.state);
    if (b.drag !== null || b.drop !== null) editor.view.dispatch(setBookmarks(editor.state.tr, { drag: null, drop: null }));
  }, [editor]);
  useEffect(() => {
    window.addEventListener("dragend", stopDrag);
    return () => window.removeEventListener("dragend", stopDrag);
  }, [stopDrag]);

  const all = gaps(editor.state.doc);
  const gapTop = (i: number) => (i === 0 ? (boxes[0]?.top ?? 0) - 14 : i >= boxes.length ? (boxes.at(-1)?.bottom ?? 0) + 14 : (boxes[i - 1].bottom + boxes[i].top) / 2);
  const activePos = hover ?? cursor;
  const at = boxes.findIndex((b) => b.pos === activePos);
  const active = boxes[at];

  return (
    <div
      ref={wrap}
      className={`bs-canvas ${picking ? "is-picking" : ""}`}
      onMouseMove={(e) => {
        const y = e.clientY - wrap.current!.getBoundingClientRect().top;
        const b = boxes.find((x) => y >= x.top - 8 && y <= x.bottom + 8);
        if (b && b.pos !== hover) setHover(b.pos);
      }}
      onMouseLeave={() => setHover(null)}
      onKeyDownCapture={(e) => {
        if (!slash || e.nativeEvent.isComposing) return;
        const keys: Record<string, () => void> = {
          ArrowDown: () => setPick((chosen + 1) % Math.max(1, found.length)),
          ArrowUp: () => setPick((chosen - 1 + found.length) % Math.max(1, found.length)),
          Enter: () => found[chosen] && run(found[chosen], slash.from, slash),
          Escape: () => ((closed.current = slash.from), setSlash(null)),
        };
        if (keys[e.key] && (found.length || e.key === "Escape")) {
          e.preventDefault();
          e.stopPropagation();
          keys[e.key]();
        }
      }}
      onDragOverCapture={(e) => {
        if (!editable || !ours(e)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = bookmarks(editor.state).drag !== null ? "move" : "copy";
        const drop = gapAt(e.clientY);
        if (bookmarks(editor.state).drop !== drop) editor.view.dispatch(setBookmarks(editor.state.tr, { drop }));
      }}
      onDragLeave={(e) => !wrap.current!.contains(e.relatedTarget as Node) && bookmarks(editor.state).drop !== null && editor.view.dispatch(setBookmarks(editor.state.tr, { drop: null }))}
      onDropCapture={(e) => {
        if (!editable || !ours(e)) return;
        e.preventDefault();
        e.stopPropagation();
        const { drag, drop } = bookmarks(editor.state);
        const to = drop ?? gapAt(e.clientY);
        const files = [...e.dataTransfer.files].filter(isPhoto);
        stopDrag();
        if (drag !== null) act.moveTo(drag, to);
        else if (files.length) onDropFiles(files, to);
      }}
    >
      {children}
      {editable && boxes.length > 0 && (
        <div className="bs-over">
          {all.map((pos, i) => {
            const near = picking || at === i || at === i - 1;
            return (
              <button
                key={i}
                type="button"
                className={`bs-gap ${near ? "is-near" : ""}`}
                style={{ top: gapTop(i) }}
                tabIndex={near ? 0 : -1}
                aria-label={picking ? `${picking} (vị trí ${i + 1})` : `Thêm nội dung vào vị trí ${i + 1}`}
                title={picking ?? "Thêm nội dung vào đây"}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => (picking ? onGap(pos) : setMenu({ pos, top: gapTop(i) + 16 }))}
              >
                <i>
                  <Icon name="plus" size={16} />
                </i>
                {picking && <span>{picking}</span>}
              </button>
            );
          })}
          {active && !picking && (
            <button
              type="button"
              className="bs-grip"
              style={{ top: active.top }}
              draggable
              aria-label="Tùy chọn khối này. Kéo để di chuyển"
              title="Kéo để di chuyển · bấm để xem tùy chọn"
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", "");
                const el = editor.view.nodeDOM(active.pos) as HTMLElement | null;
                if (el) e.dataTransfer.setDragImage(el, 10, 10);
                editor.view.dispatch(setBookmarks(editor.state.tr, { drag: active.pos }));
              }}
              onClick={() => setBlockMenu({ pos: active.pos, top: active.top + 30 })}
            >
              <Icon name="grip" size={18} />
            </button>
          )}
          {menu && <InsertMenu items={INSERT_ITEMS} style={{ top: menu.top }} onPick={(it) => run(it, menu.pos)} onClose={() => setMenu(null)} />}
          {blockMenu && <BlockMenu editor={editor} pos={blockMenu.pos} style={{ top: blockMenu.top }} onClose={() => setBlockMenu(null)} onAdd={(pos, top) => setMenu({ pos, top })} />}
          {slash && <InsertMenu items={found} active={chosen} style={{ top: slash.top, left: slash.left }} onPick={(it) => run(it, slash.from, slash)} onClose={() => setSlash(null)} />}
        </div>
      )}
    </div>
  );
}

export function BlockMenu({ editor, pos, style, onClose, onAdd }: { editor: Editor; pos: number; style?: React.CSSProperties; onClose: () => void; onAdd: (pos: number, top: number) => void }) {
  const act = blockActions(editor);
  const node = editor.state.doc.nodeAt(pos);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector("button")?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && onClose();
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [onClose]);
  if (!node) return null;
  const top = Number(style?.top ?? 0);
  const row = (icon: Parameters<typeof Icon>[0]["name"], label: string, run: () => void) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        onClose();
        run();
      }}
    >
      <Icon name={icon} size={18} />
      <b>{label}</b>
    </button>
  );
  return (
    <div ref={box} role="menu" aria-label="Tùy chọn khối" className="bs-menu bs-small" style={style} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), onClose())}>
      {row("plus", "Thêm phía trước", () => onAdd(pos, top))}
      {row("plus", "Thêm phía sau", () => onAdd(pos + node.nodeSize, top))}
      {row("up", "Chuyển lên", () => act.move(pos, -1))}
      {row("down", "Chuyển xuống", () => act.move(pos, 1))}
      {row("copy", "Nhân đôi", () => act.duplicate(pos))}
      {node.type.name === "callout" && (
        <>
          {row("callout", "Hộp thông tin", () => act.setTone(pos, "info"))}
          {row("callout", "Hộp mẹo hay", () => act.setTone(pos, "tip"))}
          {row("callout", "Hộp lưu ý", () => act.setTone(pos, "warning"))}
        </>
      )}
      {row("trash", "Xóa khối", () => act.remove(pos))}
    </div>
  );
}
