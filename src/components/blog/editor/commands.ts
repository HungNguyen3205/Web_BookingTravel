import { Fragment, type Node as PMNode, type Schema } from "@tiptap/pm/model";
import { NodeSelection, TextSelection, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { newSlotId, type DocNode, type GalleryItem } from "@/lib/blog/doc";

/** Where things go in the article. Everything here works on a transaction and an explicit position — never on "the current cursor". */

export const toNodes = (schema: Schema, blocks: DocNode[]) => blocks.map((b) => schema.nodeFromJSON(b));

/**
 * Put blocks at `pos` and return where the first one landed.
 * Between two blocks: right there. Inside a text block: at its start → before it, at its end → after it,
 * in the middle → the text is split and the blocks go between the halves (all text and formatting stays).
 * An empty paragraph is replaced. Never falls back to the end of the article.
 */
export function insertBlocks(tr: Transaction, pos: number, nodes: PMNode[]): number {
  const content = Fragment.from(nodes);
  const $pos = tr.doc.resolve(pos);
  const fits = (depth: number, from: number, to = from) => $pos.node(depth).canReplace(from, to, content);
  if ($pos.parent.isTextblock) {
    const d = $pos.depth - 1;
    const i = $pos.index(d);
    if (!$pos.parent.content.size && $pos.parent.type.name === "paragraph" && fits(d, i, i + 1)) {
      tr.replaceWith($pos.before(), $pos.after(), content);
      return $pos.before();
    }
    if ($pos.parentOffset === 0 && fits(d, i)) {
      tr.insert($pos.before(), content);
      return $pos.before();
    }
    if ($pos.parentOffset === $pos.parent.content.size && fits(d, i + 1)) {
      tr.insert($pos.after(), content);
      return $pos.after();
    }
    if (fits(d, i + 1)) {
      tr.split(pos);
      tr.insert(pos + 1, content);
      return pos + 1;
    }
  } else if (fits($pos.depth, $pos.index())) {
    tr.insert(pos, content);
    return pos;
  }
  // this container cannot hold the blocks (e.g. between two list items): the nearest one around it that can, right after
  for (let d = $pos.depth - 1; d >= 0; d--)
    if (fits(d, $pos.indexAfter(d))) {
      const at = $pos.after(d + 1);
      tr.insert(at, content);
      return at;
    }
  throw new RangeError("no place for these blocks");
}

/** Move one block to a gap between blocks, in a single undo step. Returns its new position, or null when it would not move. */
export function moveBlock(tr: Transaction, from: number, to: number): number | null {
  const node = tr.doc.nodeAt(from);
  if (!node || (to >= from && to <= from + node.nodeSize)) return null;
  tr.delete(from, from + node.nodeSize);
  const at = tr.mapping.map(to);
  tr.insert(at, node);
  return at;
}

/** Same content, new place ids: two places in an article never share one. */
export function withNewSlots(node: PMNode, needs: (slotId: string) => boolean = () => true): PMNode {
  if (node.type.name === "figure") return needs(node.attrs.slotId) ? node.type.create({ ...node.attrs, slotId: newSlotId() }) : node;
  if (node.type.name === "gallery") return node.type.create({ ...node.attrs, items: (node.attrs.items as GalleryItem[]).map((i) => (needs(i.slotId) ? { ...i, slotId: newSlotId() } : i)) });
  if (!node.childCount) return node;
  return node.copy(mapFragment(node.content, needs));
}
export function mapFragment(content: Fragment, needs: (slotId: string) => boolean): Fragment {
  const out: PMNode[] = [];
  content.forEach((n) => out.push(withNewSlots(n, needs)));
  return Fragment.from(out);
}

export type SlotPlace = { pos: number; node: PMNode; index: number | null; item: GalleryItem };
/** Every photo place of the document, in order. index = position inside a photo group. */
export function slots(doc: PMNode): SlotPlace[] {
  const out: SlotPlace[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name === "figure") out.push({ pos, node, index: null, item: node.attrs as unknown as GalleryItem });
    else if (node.type.name === "gallery") (node.attrs.items as GalleryItem[]).forEach((item, index) => out.push({ pos, node, index, item }));
  });
  return out;
}
export const findSlot = (doc: PMNode, slotId: string) => slots(doc).find((s) => s.item.slotId === slotId) ?? null;

/** Change a photo place without touching its position or layout. */
export function patchSlot(tr: Transaction, slotId: string, patch: Partial<GalleryItem>): boolean {
  const s = findSlot(tr.doc, slotId);
  if (!s) return false;
  if (s.index === null) for (const [k, v] of Object.entries(patch)) tr.setNodeAttribute(s.pos, k, v);
  else tr.setNodeAttribute(s.pos, "items", (s.node.attrs.items as GalleryItem[]).map((it, i) => (i === s.index ? { ...it, ...patch } : it)));
  return true;
}
/** Remove one photo place; a group left empty goes too. Text around it is untouched. */
export function removeSlot(tr: Transaction, slotId: string): boolean {
  const s = findSlot(tr.doc, slotId);
  if (!s) return false;
  const items = s.index === null ? [] : (s.node.attrs.items as GalleryItem[]).filter((_, i) => i !== s.index);
  if (items.length) tr.setNodeAttribute(s.pos, "items", items);
  else tr.delete(s.pos, s.pos + s.node.nodeSize);
  return true;
}

/** Positions between top-level blocks: before the first, between each two, after the last. */
export function gaps(doc: PMNode): number[] {
  const out = [0];
  doc.forEach((n, offset) => out.push(offset + n.nodeSize));
  return out;
}

/**
 * A photo stays selected after it is put in. Typing or pasting then must not replace it, which is ProseMirror's default:
 * the cursor moves to an empty paragraph right below instead. Answers whether it had to.
 */
export function stepOffBlock(view: EditorView) {
  const { selection, schema, tr } = view.state;
  if (!(selection instanceof NodeSelection) || !selection.node.isBlock) return false;
  const next = view.state.doc.resolve(selection.to).nodeAfter;
  if (!(next?.type.name === "paragraph" && !next.content.size)) tr.insert(selection.to, schema.nodes.paragraph.create());
  view.dispatch(tr.setSelection(TextSelection.create(tr.doc, selection.to + 1)).scrollIntoView());
  return true;
}
