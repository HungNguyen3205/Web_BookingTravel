import type { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { figure, heading, newSlotId, para, type DocNode } from "@/lib/blog/doc";
import { insertBlocks, toNodes } from "./commands";
import type { IconName } from "./icons";

export type InsertItem = { key: string; label: string; hint: string; icon: IconName; words: string; photo?: boolean; blocks?: () => DocNode[] };
const cell = (type: string) => ({ type, content: [para()] });

/** The same list for the "+" buttons, the "/" menu and the toolbar's "Thêm". */
export const INSERT_ITEMS: InsertItem[] = [
  { key: "photo", label: "Ảnh", hint: "Từ máy hoặc thư viện", icon: "photo", words: "anh hinh photo image", photo: true },
  { key: "text", label: "Đoạn văn", hint: "Chữ thường", icon: "text", words: "doan van text", blocks: () => [para()] },
  { key: "h2", label: "Tiêu đề phụ lớn", hint: "Mở một mục mới (H2)", icon: "heading", words: "tieu de h2 muc heading", blocks: () => [heading(2, "")] },
  { key: "h3", label: "Tiêu đề phụ nhỏ", hint: "Mục con (H3)", icon: "heading", words: "tieu de h3 muc con", blocks: () => [heading(3, "")] },
  { key: "ul", label: "Danh sách", hint: "Gạch đầu dòng", icon: "list", words: "danh sach gach list", blocks: () => [{ type: "bulletList", content: [{ type: "listItem", content: [para()] }] }] },
  { key: "ol", label: "Danh sách số", hint: "Các bước 1, 2, 3", icon: "numbers", words: "danh sach so buoc", blocks: () => [{ type: "orderedList", content: [{ type: "listItem", content: [para()] }] }] },
  {
    key: "gallery",
    label: "Nhóm ảnh",
    hint: "2–3 ảnh cạnh nhau",
    icon: "gallery",
    words: "nhom anh gallery cot",
    blocks: () => [{ type: "gallery", attrs: { columns: 2, ratio: "4:3", fit: "cover", items: [0, 1].map(() => ({ slotId: newSlotId(), assetId: null, hint: "", alt: "", caption: "" })) } }],
  },
  { key: "table", label: "Bảng", hint: "3 cột, 3 hàng", icon: "table", words: "bang table gia", blocks: () => [{ type: "table", content: ["tableHeader", "tableCell", "tableCell"].map((t) => ({ type: "tableRow", content: [cell(t), cell(t), cell(t)] })) }] },
  { key: "quote", label: "Trích dẫn", hint: "Lời khách, câu hay", icon: "quote", words: "trich dan quote", blocks: () => [{ type: "blockquote", content: [para()] }] },
  { key: "info", label: "Hộp thông tin", hint: "Nền xanh dương", icon: "callout", words: "hop thong tin ghi chu", blocks: () => [{ type: "callout", attrs: { tone: "info" }, content: [para()] }] },
  { key: "tip", label: "Hộp mẹo hay", hint: "Nền xanh lá", icon: "callout", words: "hop meo tip", blocks: () => [{ type: "callout", attrs: { tone: "tip" }, content: [para()] }] },
  { key: "warning", label: "Hộp lưu ý", hint: "Nền cam", icon: "callout", words: "hop luu y canh bao", blocks: () => [{ type: "callout", attrs: { tone: "warning" }, content: [para()] }] },
  { key: "cta", label: "Nút liên hệ", hint: "Lời mời kèm nút bấm", icon: "button", words: "nut lien he cta goi", blocks: () => [{ type: "cta", attrs: { label: "", url: "", note: "", align: "center" } }] },
  { key: "hr", label: "Đường kẻ", hint: "Ngăn hai phần", icon: "line", words: "duong ke ngan", blocks: () => [{ type: "horizontalRule" }] },
];
export const plain = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
export const searchItems = (q: string) => INSERT_ITEMS.filter((i) => !q || plain(`${i.label} ${i.words}`).includes(plain(q)));

/** Put blocks at an explicit position, select the first one and show it. `clear` removes the typed "/…" first. */
export function putBlocks(editor: Editor, pos: number, blocks: DocNode[], clear?: { from: number; to: number }) {
  const { tr, schema } = editor.state;
  if (clear) tr.delete(clear.from, clear.to);
  const at = insertBlocks(tr, clear ? tr.mapping.map(pos) : pos, toNodes(schema, blocks));
  const node = tr.doc.nodeAt(at)!;
  tr.setSelection(node.isAtom ? NodeSelection.create(tr.doc, at) : TextSelection.near(tr.doc.resolve(at + 1)));
  editor.view.dispatch(tr.scrollIntoView());
  if (node.type.name !== "cta") editor.view.focus();
  return at;
}
export const photoBlocks = (list: { slotId: string; assetId: string | null; alt: string; hint: string }[], layout: "single" | 2 | 3): DocNode[] =>
  layout === "single" || list.length < 2 ? list.map((i) => figure(i)) : [{ type: "gallery", attrs: { columns: layout, ratio: "4:3", fit: "cover", items: list.map((i) => ({ ...i, caption: "" })) } }];
