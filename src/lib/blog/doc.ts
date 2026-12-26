/**
 * The article document: an ordered tree of nodes, photos included, in the JSON shape Tiptap/ProseMirror uses.
 * This file has no browser or server dependency. `cleanDoc` is the gate every document passes before it is stored
 * or rendered: only known nodes, marks, attributes and safe URLs survive, whatever the browser, an API client or the AI sent.
 */
export type Mark = { type: string; attrs?: Record<string, unknown> };
export type DocNode = { type: string; attrs?: Record<string, unknown>; content?: DocNode[]; marks?: Mark[]; text?: string };

export const SCHEMA_VERSION = 1;
export const WIDTHS = [25, 33, 50, 66, 75, 100] as const;
export const RATIOS = ["auto", "16:9", "4:3", "1:1", "3:4"] as const;
export const FOCUS = ["center", "top", "bottom", "left", "right"] as const;
export const TONES = ["info", "tip", "warning"] as const;

export const newSlotId = () => `s${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

export type FigureAttrs = {
  /** stable id of this place in the article: uploads find their place by it, never by the cursor */
  slotId: string;
  /** null = an empty place (template suggestion, or a photo still uploading) */
  assetId: string | null;
  hint: string;
  alt: string;
  caption: string;
  align: "left" | "center" | "right";
  width: number;
  ratio: (typeof RATIOS)[number];
  fit: "cover" | "contain";
  focus: (typeof FOCUS)[number];
};
export type GalleryItem = Pick<FigureAttrs, "slotId" | "assetId" | "hint" | "alt" | "caption">;

export const figure = (attrs: Partial<FigureAttrs> = {}): DocNode => ({
  type: "figure",
  attrs: { slotId: newSlotId(), assetId: null, hint: "", alt: "", caption: "", align: "center", width: 100, ratio: "auto", fit: "cover", focus: "center", ...attrs },
});
export const text = (value: string, marks?: Mark[]): DocNode => ({ type: "text", text: value, ...(marks?.length ? { marks } : {}) });
export const para = (value = ""): DocNode => ({ type: "paragraph", ...(value ? { content: [text(value)] } : {}) });
export const heading = (level: 2 | 3, value: string): DocNode => ({ type: "heading", attrs: { level }, content: value ? [text(value)] : [] });
export const emptyDoc = (): DocNode => ({ type: "doc", content: [para()] });

/** Links the site may print: http(s), mail, phone, a path on the site, or an anchor. Everything else (javascript:, data:, //host) is refused. */
export function safeUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const url = raw.trim();
  if (!url || url.length > 2000 || /[\u0000-\u0020\u007f\\<>"`]/.test(url)) return null;
  if (/^(https?:\/\/[^/]|mailto:[^/]|tel:[+\d])/i.test(url)) return url;
  if (/^(\/(?!\/)|#[\w-])/.test(url)) return url;
  return null;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, max) : "");
const line = (v: unknown, max: number) => str(v, max).replace(/\s+/g, " ").trim();
const oneOf = <T>(v: unknown, list: readonly T[], fallback: T) => (list.includes(v as T) ? (v as T) : fallback);
const idOr = (v: unknown) => (typeof v === "string" && /^[\w-]{1,64}$/.test(v) ? v : null);
const int = (v: unknown, min: number, max: number, fallback: number) => (Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? (v as number) : fallback);

const INLINE_MARKS = ["bold", "italic", "underline", "strike"];
function cleanMarks(marks: unknown): Mark[] {
  if (!Array.isArray(marks)) return [];
  const out: Mark[] = [];
  for (const m of marks) {
    if (!m || out.some((o) => o.type === m.type)) continue;
    if (INLINE_MARKS.includes(m.type)) out.push({ type: m.type });
    else if (m.type === "link") {
      const href = safeUrl(m.attrs?.href);
      if (href) out.push({ type: "link", attrs: { href } });
    }
  }
  return out;
}

function cleanInline(nodes: unknown): DocNode[] {
  if (!Array.isArray(nodes)) return [];
  const out: DocNode[] = [];
  for (const n of nodes as DocNode[]) {
    if (n?.type === "text") {
      const value = str(n.text, 100_000);
      const marks = cleanMarks(n.marks);
      if (value) out.push(text(value, marks));
    } else if (n?.type === "hardBreak") out.push({ type: "hardBreak" });
    else if (Array.isArray(n?.content)) out.push(...cleanInline(n.content));
  }
  return out;
}

type Ctx = { nodes: number; slots: Set<string> };
const slot = (raw: unknown, ctx: Ctx) => {
  let id = typeof raw === "string" && /^[\w-]{4,40}$/.test(raw) ? raw : newSlotId();
  if (ctx.slots.has(id)) id = newSlotId();
  ctx.slots.add(id);
  return id;
};
const photo = (a: Record<string, unknown>, ctx: Ctx): GalleryItem => ({
  slotId: slot(a.slotId, ctx),
  assetId: idOr(a.assetId),
  hint: line(a.hint, 200),
  alt: line(a.alt, 300),
  caption: line(a.caption, 500),
});

function cleanBlocks(nodes: unknown, ctx: Ctx, depth: number): DocNode[] {
  if (!Array.isArray(nodes) || depth > 10) return [];
  const out: DocNode[] = [];
  /** loose text between blocks becomes a paragraph instead of being lost */
  let loose: DocNode[] = [];
  const flush = () => {
    const content = cleanInline(loose);
    if (content.length) out.push({ type: "paragraph", content });
    loose = [];
  };
  for (const n of nodes as DocNode[]) {
    if (!n || typeof n !== "object") continue;
    if (++ctx.nodes > 8000) break;
    if (n.type === "text" || n.type === "hardBreak") {
      loose.push(n);
      continue;
    }
    flush();
    const a = (n.attrs ?? {}) as Record<string, unknown>;
    switch (n.type) {
      case "paragraph": {
        const content = cleanInline(n.content);
        out.push({ type: "paragraph", ...(content.length ? { content } : {}) });
        break;
      }
      case "heading": {
        const content = cleanInline(n.content);
        out.push({ type: "heading", attrs: { level: a.level === 3 || (typeof a.level === "number" && a.level > 3) ? 3 : 2 }, ...(content.length ? { content } : {}) });
        break;
      }
      case "bulletList":
      case "orderedList": {
        const items = (n.content ?? [])
          .filter((i) => i?.type === "listItem")
          .map((i) => {
            const content = cleanBlocks(i.content, ctx, depth + 1);
            if (content[0]?.type !== "paragraph") content.unshift(para());
            return { type: "listItem", content };
          });
        if (items.length) out.push({ type: n.type, ...(n.type === "orderedList" ? { attrs: { start: int(a.start, 0, 9999, 1) } } : {}), content: items });
        break;
      }
      case "blockquote":
      case "callout": {
        const content = cleanBlocks(n.content, ctx, depth + 1);
        out.push({ type: n.type, ...(n.type === "callout" ? { attrs: { tone: oneOf(a.tone, TONES, "info") } } : {}), content: content.length ? content : [para()] });
        break;
      }
      case "table": {
        const rows = (n.content ?? [])
          .filter((r) => r?.type === "tableRow")
          .slice(0, 200)
          .map((r) => ({
            type: "tableRow",
            content: (r.content ?? [])
              .filter((c) => c?.type === "tableCell" || c?.type === "tableHeader")
              .slice(0, 30)
              .map((c) => {
                const content = cleanBlocks(c.content, ctx, depth + 1);
                return {
                  type: c.type,
                  attrs: { colspan: int(c.attrs?.colspan, 1, 30, 1), rowspan: int(c.attrs?.rowspan, 1, 200, 1) },
                  content: content.length ? content : [para()],
                };
              }),
          }))
          .filter((r) => r.content.length);
        if (rows.length) out.push({ type: "table", content: rows });
        break;
      }
      case "horizontalRule":
        out.push({ type: "horizontalRule" });
        break;
      case "figure":
        out.push({
          type: "figure",
          attrs: {
            ...photo(a, ctx),
            align: oneOf(a.align, ["left", "center", "right"], "center"),
            width: oneOf(a.width, WIDTHS as readonly number[], 100),
            ratio: oneOf(a.ratio, RATIOS, "auto"),
            fit: oneOf(a.fit, ["cover", "contain"], "cover"),
            focus: oneOf(a.focus, FOCUS, "center"),
          },
        });
        break;
      case "gallery": {
        const items = (Array.isArray(a.items) ? a.items : []).slice(0, 30).map((i) => photo((i ?? {}) as Record<string, unknown>, ctx));
        if (items.length) out.push({ type: "gallery", attrs: { items, columns: a.columns === 3 ? 3 : 2, ratio: oneOf(a.ratio, RATIOS, "4:3"), fit: oneOf(a.fit, ["cover", "contain"], "cover") } });
        break;
      }
      case "cta":
        out.push({
          type: "cta",
          attrs: { label: line(a.label, 80), url: safeUrl(a.url) ?? "", note: line(a.note, 300), align: oneOf(a.align, ["left", "center", "right"], "center") },
        });
        break;
      default:
        // unknown wrapper: keep what is inside it
        out.push(...cleanBlocks(n.content, ctx, depth + 1));
    }
  }
  flush();
  return out;
}

export function cleanDoc(input: unknown): DocNode {
  const root = input as DocNode | null;
  const content = cleanBlocks(root?.type === "doc" ? root.content : Array.isArray(input) ? input : [], { nodes: 0, slots: new Set() }, 0);
  return { type: "doc", content: content.length ? content : [para()] };
}

/* ---------- reading a document ---------- */
export function walk(node: DocNode, visit: (n: DocNode) => void) {
  visit(node);
  node.content?.forEach((c) => walk(c, visit));
}

export const itemsOf = (n: DocNode) => (n.type === "gallery" ? ((n.attrs?.items as GalleryItem[]) ?? []) : n.type === "figure" ? [n.attrs as unknown as GalleryItem] : []);

export function assetIds(doc: DocNode): string[] {
  const ids = new Set<string>();
  walk(doc, (n) => itemsOf(n).forEach((i) => i.assetId && ids.add(i.assetId)));
  return [...ids];
}

/** Swap asset ids everywhere (copying an article to another website). null = leave an empty place. */
export function mapAssets(doc: DocNode, map: (id: string) => string | null): DocNode {
  const one = <T extends { assetId?: unknown; hint?: unknown }>(a: T): T => {
    if (typeof a.assetId !== "string") return a;
    const next = map(a.assetId);
    return { ...a, assetId: next, hint: next ? a.hint : a.hint || "Ảnh không thuộc website này — chọn ảnh khác" };
  };
  const visit = (n: DocNode): DocNode => ({
    ...n,
    ...(n.type === "figure" ? { attrs: one(n.attrs ?? {}) } : n.type === "gallery" ? { attrs: { ...n.attrs, items: itemsOf(n).map(one) } } : {}),
    ...(n.content ? { content: n.content.map(visit) } : {}),
  });
  return visit(doc);
}

export function plainText(node: DocNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  const inner = (node.content ?? []).map(plainText).join("");
  return ["paragraph", "heading"].includes(node.type) ? `${inner}\n` : inner;
}

export type Heading = { level: 2 | 3; text: string; id: string };
const anchor = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "muc";

/** H2/H3 in order, each with a unique anchor — the automatic table of contents. */
export function headings(doc: DocNode): Heading[] {
  const seen = new Map<string, number>();
  const out: Heading[] = [];
  walk(doc, (n) => {
    if (n.type !== "heading") return;
    const label = plainText(n).trim();
    if (!label) return;
    const base = anchor(label);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    out.push({ level: n.attrs?.level === 3 ? 3 : 2, text: label, id: count > 1 ? `${base}-${count}` : base });
  });
  return out;
}

export const VERIFY_MARK = /\[cần xác minh:[^\]]*\]/gi;

/** Things worth fixing before the article goes public. They never block typing or saving. */
export function reviewDoc(doc: DocNode) {
  let emptySlots = 0;
  let missingAlt = 0;
  let badCta = 0;
  let images = 0;
  walk(doc, (n) => {
    for (const i of itemsOf(n)) {
      if (!i.assetId) emptySlots++;
      else {
        images++;
        if (!i.alt) missingAlt++;
      }
    }
    if (n.type === "cta" && (!n.attrs?.label || !n.attrs?.url)) badCta++;
  });
  const body = plainText(doc);
  return { emptySlots, missingAlt, badCta, images, unverified: body.match(VERIFY_MARK)?.length ?? 0, words: body.split(/\s+/).filter(Boolean).length };
}
export const isBlank = (doc: DocNode) => !plainText(doc).trim() && !assetIds(doc).length;
/** empty photo places among top-level blocks */
export const countSlots = (blocks: DocNode[]) => blocks.filter((b) => b.type === "figure" && !b.attrs?.assetId).length;
