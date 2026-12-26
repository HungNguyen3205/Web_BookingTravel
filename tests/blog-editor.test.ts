import assert from "node:assert/strict";
import { test } from "node:test";
import { getSchema } from "@tiptap/core";
import { history, undo, redo } from "@tiptap/pm/history";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { baseExtensions } from "../src/components/blog/editor/schema";
import { Bookmarks, bookmarks, setBookmarks } from "../src/components/blog/editor/plugins";
import { findSlot, gaps, insertBlocks, moveBlock, patchSlot, removeSlot, toNodes } from "../src/components/blog/editor/commands";
import { cleanDoc, figure, heading, para, text, type DocNode } from "../src/lib/blog/doc";
import { builtinTemplates } from "../src/lib/blog/templates";

const schema = getSchema(baseExtensions());
const doc = (...content: DocNode[]) => schema.nodeFromJSON({ type: "doc", content });
const X = (caption = "X") => figure({ caption, slotId: `slot-${caption}` });
const state = (...content: DocNode[]) => EditorState.create({ doc: doc(...content), plugins: [history(), ...Bookmarks.config.addProseMirrorPlugins!.call({} as never)] });
/** "A [X] B" */
const show = (n: { content: { type: { name: string }; attrs: Record<string, unknown>; textContent: string }[] } | { toJSON: () => DocNode }) => {
  const visit = (d: DocNode): string => (d.type === "figure" ? `[${d.attrs!.caption}]` : d.type === "gallery" ? `{${(d.attrs!.items as { caption: string }[]).map((i) => i.caption)}}` : d.type === "text" ? d.text! : ["paragraph", "heading"].includes(d.type) ? (d.content ?? []).map(visit).join("") : (d.content ?? []).map(visit).join("|"));
  return visit((n as { toJSON: () => DocNode }).toJSON());
};
const posOf = (d: ReturnType<typeof doc>, needle: string, offset = 0) => {
  let at = -1;
  d.descendants((n, pos) => {
    if (n.isText && n.text!.includes(needle)) at = pos + n.text!.indexOf(needle) + offset;
  });
  return at;
};

test("every place of a paragraph: before, middle (split, nothing lost), after, and exactly between two blocks", () => {
  const s = state(para("Một hai ba"), para("Bốn"));
  const at = (pos: number) => {
    const tr = s.tr;
    insertBlocks(tr, pos, toNodes(schema, [X()]));
    tr.doc.check();
    return show(tr.doc);
  };
  assert.equal(at(1), "[X]|Một hai ba|Bốn");
  assert.equal(at(1 + "Một hai".length), "Một hai|[X]| ba|Bốn");
  assert.equal(at(1 + "Một hai ba".length), "Một hai ba|[X]|Bốn");
  assert.equal(at(gaps(s.doc)[1]), "Một hai ba|[X]|Bốn");
  assert.equal(at(0), "[X]|Một hai ba|Bốn");
});

test("splitting inside bold and linked text keeps the formatting on both halves", () => {
  const s = state({ type: "paragraph", content: [text("in đậm có liên kết", [{ type: "bold" }, { type: "link", attrs: { href: "https://a.vn" } }])] });
  const tr = s.tr;
  insertBlocks(tr, posOf(s.doc, "có"), toNodes(schema, [X()]));
  const json = cleanDoc(tr.doc.toJSON()).content!;
  assert.deepEqual([json[0].content![0].text, json[2].content![0].text], ["in đậm ", "có liên kết"]);
  assert.deepEqual(json[0].content![0].marks, json[2].content![0].marks);
  assert.equal(json[0].content![0].marks!.length, 2);
});

test("inside headings, lists, notes and table cells the photo stays at the chosen place", () => {
  const li = (v: string) => ({ type: "listItem", content: [para(v)] });
  const s = state(heading(2, "Đầu cuối"), { type: "bulletList", content: [li("một hai"), li("ba")] }, { type: "callout", attrs: { tone: "tip" }, content: [para("mẹo hay")] }, { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [para("ô bảng")] }] }] }, para("cuối cùng"));
  for (const [needle, offset, want] of [["Đầu cuối", 4, "Đầu |[X]|cuối|"], ["một hai", 0, "[X]|một hai"], ["một hai", 4, "một |[X]|hai"], ["mẹo hay", 4, "mẹo |[X]|hay"], ["ô bảng", 6, "ô bảng|[X]"]] as const) {
    const tr = s.tr;
    insertBlocks(tr, posOf(s.doc, needle, offset), toNodes(schema, [X()]));
    tr.doc.check();
    assert.ok(show(tr.doc).includes(want), `${needle}@${offset}: ${show(tr.doc)}`);
    assert.ok(show(tr.doc).endsWith("cuối cùng"), "never sent to the end");
  }
  // between two list items: right after the list, not at the end of the article
  const between = s.doc.resolve(posOf(s.doc, "ba")).before(-1);
  const tr = s.tr;
  insertBlocks(tr, between, toNodes(schema, [X()]));
  tr.doc.check();
  assert.ok(show(tr.doc).indexOf("[X]") < show(tr.doc).indexOf("mẹo hay"), show(tr.doc));
});

test("an empty paragraph is used up; several photos keep the chosen order", () => {
  const s = state(para("A"), para(), para("B"));
  const tr = s.tr;
  insertBlocks(tr, 4, toNodes(schema, [X("1"), X("2"), X("3")]));
  assert.equal(show(tr.doc), "A|[1]|[2]|[3]|B");
});

test("the bookmark follows edits made elsewhere, ignores the cursor, and is lost only with its own text", () => {
  let s = state(para("Đoạn A"), para("Đoạn B dài"), para("Đoạn C"));
  const pos = posOf(s.doc, "B dài", 1);
  s = s.apply(setBookmarks(s.tr, { insert: { from: pos, to: pos, replace: false } }));
  s = s.apply(s.tr.insertText("thêm chữ ", 1));
  s = s.apply(s.tr.setSelection(TextSelection.create(s.doc, s.doc.content.size - 1)));
  const tr = s.tr;
  insertBlocks(tr, bookmarks(s).insert!.to, toNodes(schema, [X()]));
  assert.equal(show(tr.doc), "thêm chữ Đoạn A|Đoạn B|[X]| dài|Đoạn C");
  const from = posOf(s.doc, "Đoạn B") - 1;
  s = s.apply(s.tr.delete(from, from + s.doc.nodeAt(from)!.nodeSize));
  assert.equal(bookmarks(s).insert, null);
  assert.equal(bookmarks(s).insertLost, true);
});

test("move to a gap is one undo step and keeps caption, size and id", () => {
  let s = state(para("A"), para("B"), para("C"), figure({ slotId: "keep-me", caption: "X", assetId: "a1", width: 50, align: "right" }));
  const last = gaps(s.doc)[3];
  const attrs = s.doc.nodeAt(last)!.attrs;
  const tr = s.tr;
  const at = moveBlock(tr, last, gaps(s.doc)[1])!;
  s = s.apply(tr);
  assert.equal(show(s.doc), "A|[X]|B|C");
  assert.deepEqual(s.doc.nodeAt(at)!.attrs, attrs);
  undo(s, (t) => (s = s.apply(t)));
  assert.equal(show(s.doc), "A|B|C|[X]");
  redo(s, (t) => (s = s.apply(t)));
  assert.equal(show(s.doc), "A|[X]|B|C");
  assert.equal(moveBlock(s.tr, gaps(s.doc)[1], gaps(s.doc)[2]), null, "dropping it where it is changes nothing");
  const down = s.tr;
  moveBlock(down, gaps(s.doc)[1], gaps(s.doc)[4]);
  assert.equal(show(down.doc), "A|B|C|[X]");
});

test("replace keeps place and layout; delete keeps the neighbours; group items work the same", () => {
  const s = state(para("A"), figure({ slotId: "s1-x", caption: "X", assetId: "old", width: 33, align: "left" }), { type: "gallery", attrs: { items: [{ slotId: "g1-x", assetId: null, hint: "", alt: "", caption: "g1" }, { slotId: "g2-x", assetId: null, hint: "", alt: "", caption: "g2" }], columns: 2, ratio: "4:3", fit: "cover" } }, para("B"));
  const tr = s.tr;
  patchSlot(tr, "s1-x", { assetId: "new" });
  const f = findSlot(tr.doc, "s1-x")!;
  assert.deepEqual([f.node.attrs.assetId, f.node.attrs.width, f.node.attrs.align, f.node.attrs.caption], ["new", 33, "left", "X"]);
  patchSlot(tr, "g2-x", { assetId: "pic" });
  assert.equal(findSlot(tr.doc, "g2-x")!.item.assetId, "pic");
  assert.equal(findSlot(tr.doc, "g1-x")!.item.assetId, null);
  removeSlot(tr, "g1-x");
  removeSlot(tr, "s1-x");
  assert.equal(show(tr.doc), "A|{g2}|B");
  assert.equal(patchSlot(tr, "s1-x", { assetId: "late" }), false, "a deleted place is never brought back");
});

test("the server's document rules and the editor's schema agree", () => {
  for (const t of builtinTemplates()) {
    const node = schema.nodeFromJSON(t.contentJson);
    node.check();
    assert.deepEqual(cleanDoc(node.toJSON()), cleanDoc(t.contentJson));
  }
});
