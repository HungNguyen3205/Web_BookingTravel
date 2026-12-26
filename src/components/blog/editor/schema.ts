import { mergeAttributes, Node, type Extensions } from "@tiptap/core";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import { cleanDoc, figure, safeUrl, TONES } from "@/lib/blog/doc";

/** The editor's document rules, the same shapes as lib/blog/doc.ts. No React here, so tests can build the schema in Node. */

/** Photos and buttons travel through the clipboard as one element carrying their attributes, checked again when read. */
const parseAttrs = (type: string) => (el: HTMLElement) => {
  try {
    return cleanDoc({ type: "doc", content: [{ type, attrs: JSON.parse(el.getAttribute("data-attrs") ?? "{}") }] }).content![0].attrs ?? {};
  } catch {
    return false;
  }
};
const atom = (name: string, attrs: Record<string, unknown>) =>
  Node.create({
    name,
    group: "block",
    atom: true,
    selectable: true,
    draggable: false, // dragging is handled by drag.ts, which snaps to the gaps between blocks
    isolating: true,
    addAttributes: () => Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, { default: v, rendered: false }])),
    parseHTML: () => [{ tag: `div[data-dbs="${name}"]`, getAttrs: parseAttrs(name) }],
    renderHTML: ({ node }) => ["div", { "data-dbs": name, "data-attrs": JSON.stringify(node.attrs) }],
  });

export const Figure = atom("figure", { ...figure().attrs, slotId: "" });
export const Gallery = atom("gallery", { items: [], columns: 2, ratio: "4:3", fit: "cover" });
export const Cta = atom("cta", { label: "", url: "", note: "", align: "center" });

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes: () => ({
    tone: {
      default: "info",
      parseHTML: (el) => TONES.find((t) => el.classList.contains(`dbs-tone-${t}`)) ?? "info",
      renderHTML: (a) => ({ class: `dbs-tone-${a.tone}` }),
    },
  }),
  parseHTML: () => [{ tag: "aside" }],
  renderHTML: ({ HTMLAttributes }) => ["aside", mergeAttributes({ class: "dbs-callout" }, HTMLAttributes), 0],
});

export const baseExtensions = (nodes: { figure?: typeof Figure; gallery?: typeof Gallery; cta?: typeof Cta } = {}): Extensions => [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    link: { openOnClick: false, autolink: true, defaultProtocol: "https", isAllowedUri: (url) => safeUrl(url) !== null, HTMLAttributes: { target: null, rel: null } },
    undoRedo: { depth: 200 },
    dropcursor: { color: "#c9a45c", width: 3 },
  }),
  TableKit.configure({ table: { resizable: false } }),
  Callout,
  nodes.figure ?? Figure,
  nodes.gallery ?? Gallery,
  nodes.cta ?? Cta,
];
