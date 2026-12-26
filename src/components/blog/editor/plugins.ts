import { Extension } from "@tiptap/core";
import { Slice, type Node as PMNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Selection, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { newSlotId, type GalleryItem } from "@/lib/blog/doc";
import { mapFragment, slots, stepOffBlock } from "./commands";

/**
 * Bookmarks the editor keeps while a dialog is open, a file is dragged or the AI is thinking. They live in plugin state and
 * are carried through every change of the document, so they never depend on where the cursor is when the work ends.
 */
export type InsertAnchor = { from: number; to: number; /** the person asked to replace the selected text */ replace: boolean };
export type AiRange = { from: number; to: number; original: string };
type Marks = { insert: InsertAnchor | null; /** the text around the bookmark was deleted */ insertLost: boolean; ai: AiRange | null; drag: number | null; drop: number | null };
const none: Marks = { insert: null, insertLost: false, ai: null, drag: null, drop: null };
const key = new PluginKey<Marks>("dbs-bookmarks");

export const bookmarks = (state: EditorState): Marks => key.getState(state) ?? none;
export const setBookmarks = (tr: Transaction, change: Partial<Marks>) => tr.setMeta(key, change).setMeta("addToHistory", false);
export const rangeText = (doc: PMNode, from: number, to: number) => JSON.stringify(doc.slice(from, to).toJSON());
/** Still exactly the words the AI was given? */
export const aiFresh = (state: EditorState) => {
  const { ai } = bookmarks(state);
  return !!ai && rangeText(state.doc, ai.from, ai.to) === ai.original;
};

/** The bookmark for "insert here": after the selection, with the selected text kept. */
export const anchorAtSelection = (sel: Selection): InsertAnchor => ({ from: sel.from, to: sel.to, replace: false });
export const anchorPoint = (a: InsertAnchor) => a.to;

const widget = (text: string) => () => {
  const el = document.createElement("div");
  el.className = "bs-here";
  el.contentEditable = "false";
  el.textContent = text;
  return el;
};
const line = () => {
  const el = document.createElement("div");
  el.className = "bs-dropline";
  el.contentEditable = "false";
  return el;
};

function carry(m: Marks, tr: Transaction): Marks {
  if (!tr.docChanged) return m;
  const next = { ...m };
  if (m.insert) {
    const { from, to } = m.insert;
    const a = tr.mapping.mapResult(from, 1);
    const b = tr.mapping.mapResult(to, -1);
    if (b.deletedAcross || (from !== to && a.deletedAcross && a.pos >= b.pos)) Object.assign(next, { insert: null, insertLost: true });
    else next.insert = { ...m.insert, from: Math.min(a.pos, b.pos), to: b.pos };
  }
  if (m.ai) {
    const a = tr.mapping.map(m.ai.from, 1);
    const b = tr.mapping.map(m.ai.to, -1);
    next.ai = a < b ? { ...m.ai, from: a, to: b } : null;
  }
  if (m.drag !== null) {
    const r = tr.mapping.mapResult(m.drag, 1);
    next.drag = r.deletedAfter ? null : r.pos;
  }
  if (m.drop !== null) next.drop = tr.mapping.map(m.drop);
  return next;
}

export const Bookmarks = Extension.create({
  name: "dbsBookmarks",
  addProseMirrorPlugins() {
    return [
      new Plugin<Marks>({
        key,
        state: {
          init: () => none,
          apply: (tr, m) => {
            const change = tr.getMeta(key) as Partial<Marks> | undefined;
            return change ? { ...carry(m, tr), ...change } : carry(m, tr);
          },
        },
        props: {
          decorations(state) {
            const m = bookmarks(state);
            const out: Decoration[] = [];
            if (m.insert) {
              const $p = state.doc.resolve(m.insert.to);
              out.push(Decoration.widget(m.insert.to, widget("Ảnh sẽ chèn ở đây"), { side: $p.parent.isTextblock && $p.parentOffset === 0 ? -1 : 1, key: "here", ignoreSelection: true }));
              if (m.insert.from < m.insert.to) out.push(Decoration.inline(m.insert.from, m.insert.to, { class: m.insert.replace ? "bs-will-replace" : "bs-kept" }));
            }
            if (m.ai) out.push(Decoration.inline(m.ai.from, m.ai.to, { class: "bs-ai-range" }));
            if (m.drop !== null) out.push(Decoration.widget(m.drop, line, { side: -1, key: "drop", ignoreSelection: true }));
            return out.length ? DecorationSet.create(state.doc, out) : null;
          },
          // letters only; "Process" and "Unidentified" come from Vietnamese input methods and phone keyboards
          handleKeyDown(view, e) {
            if (!e.ctrlKey && !e.metaKey && !e.altKey && ([...e.key].length === 1 || e.key === "Process" || e.key === "Unidentified")) stepOffBlock(view);
            return false;
          },
          handleTextInput(view, _from, _to, text) {
            if (!stepOffBlock(view)) return false;
            view.dispatch(view.state.tr.insertText(text));
            return true;
          },
          /** a copied photo gets its own place id; a cut one keeps it, so an upload under way still finds it */
          transformPasted(slice, view) {
            const here = new Set(slots(view.state.doc).map((s) => s.item.slotId));
            return new Slice(mapFragment(slice.content, (id) => !id || here.has(id)), slice.openStart, slice.openEnd);
          },
        },
        /** last guard: whatever happened, no two places share an id */
        appendTransaction(trs, _old, state) {
          if (!trs.some((t) => t.docChanged)) return null;
          const seen = new Set<string>();
          const tr = state.tr;
          for (const s of slots(state.doc)) {
            if (s.item.slotId && !seen.has(s.item.slotId)) {
              seen.add(s.item.slotId);
              continue;
            }
            const fresh = newSlotId();
            seen.add(fresh);
            if (s.index === null) tr.setNodeAttribute(s.pos, "slotId", fresh);
            else tr.setNodeAttribute(s.pos, "items", (tr.doc.nodeAt(s.pos)!.attrs.items as GalleryItem[]).map((it, i) => (i === s.index ? { ...it, slotId: fresh } : it)));
          }
          return tr.docChanged ? tr.setMeta("addToHistory", false) : null;
        },
      }),
    ];
  },
});
