import { itemsOf, figure, safeUrl, text, walk, type DocNode, type Mark } from "./doc";

/**
 * Markdown ↔ document. Used for text pasted from AI tools, for converting old blog posts, and as the format spoken with the AI.
 * Extra marks:  [[ảnh: gợi ý]]  an empty photo place ·  > [!NOTE|TIP|WARNING]  a note box ·  [[KEEP:3]]  a block that must come back untouched.
 */
const escapeMd = (v: string) => v.replace(/([\\*[\]])/g, "\\$1");

function inlineMd(nodes: DocNode[] | undefined): string {
  return (nodes ?? [])
    .map((n) => {
      if (n.type === "hardBreak") return "\n";
      const raw = n.text ?? "";
      const [, lead, core, tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw)!;
      if (!core) return raw;
      let out = escapeMd(core);
      const has = (t: string) => n.marks?.some((m) => m.type === t);
      if (has("strike")) out = `~~${out}~~`;
      if (has("underline")) out = `++${out}++`;
      if (has("italic")) out = `*${out}*`;
      if (has("bold")) out = `**${out}**`;
      const href = n.marks?.find((m) => m.type === "link")?.attrs?.href;
      if (typeof href === "string") out = `[${out}](${href})`;
      return lead + out + tail;
    })
    .join("");
}

/** Blocks the text model must not touch (photos, tables, buttons) are replaced by numbered tokens and collected in `kept`. */
export function docToMarkdown(nodes: DocNode[] | undefined, kept: DocNode[]): string {
  const blocks = (list: DocNode[] | undefined, indent = ""): string =>
    (list ?? [])
      .map((n) => {
        switch (n.type) {
          case "paragraph":
            return inlineMd(n.content);
          case "heading":
            return `${n.attrs?.level === 3 ? "###" : "##"} ${inlineMd(n.content)}`;
          case "horizontalRule":
            return "---";
          case "blockquote":
          case "callout": {
            const inner = blocks(n.content);
            const tag = n.type === "callout" ? `[!${{ info: "NOTE", tip: "TIP", warning: "WARNING" }[String(n.attrs?.tone)] ?? "NOTE"}]\n` : "";
            return `${tag}${inner}`.split("\n").map((l) => `> ${l}`.trimEnd()).join("\n");
          }
          case "bulletList":
          case "orderedList":
            return (n.content ?? [])
              .map((item, i) => {
                const mark = n.type === "orderedList" ? `${Number(n.attrs?.start ?? 1) + i}. ` : "- ";
                const pad = " ".repeat(mark.length);
                return mark + blocks(item.content, indent + pad).split("\n").map((l, k) => (k && l ? pad + l : l)).join("\n");
              })
              .join("\n");
          default:
            kept.push(n);
            return `[[KEEP:${kept.length}]]`;
        }
      })
      .filter((s) => s.trim())
      .join("\n\n");
  return blocks(nodes);
}

function parseInline(src: string, marks: Mark[] = []): DocNode[] {
  const out: DocNode[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push(text(buf, marks));
    buf = "";
  };
  const add = (type: string, inner: string, attrs?: Record<string, unknown>) => {
    flush();
    out.push(...parseInline(inner, marks.some((m) => m.type === type) ? marks : [...marks, attrs ? { type, attrs } : { type }]));
  };
  for (let i = 0; i < src.length; ) {
    const rest = src.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^\\([\\`*_{}[\]()#+\-.!~|>])/.exec(rest))) buf += m[1];
    else if ((m = /^(?: {2,})?\n/.exec(rest)) || (m = /^<br\s*\/?>/i.exec(rest))) {
      flush();
      out.push({ type: "hardBreak" });
    } else if ((m = /^\*\*(?=\S)([\s\S]*?\S)\*\*(?!\*)/.exec(rest)) || (m = /^__(?=\S)([\s\S]*?\S)__/.exec(rest))) add("bold", m[1]);
    else if ((m = /^~~(?=\S)([\s\S]*?\S)~~/.exec(rest))) add("strike", m[1]);
    else if ((m = /^\+\+(?=\S)([\s\S]*?\S)\+\+/.exec(rest))) add("underline", m[1]);
    else if ((m = /^\*(?=[^\s*])((?:\\.|\*\*[^*]+\*\*|[^*\\])*?)\*/.exec(rest)) || (!/\w$/.test(buf) && (m = /^_(?=[^\s_])([^_]*?\S)_(?!\w)/.exec(rest)))) add("italic", m[1]);
    else if ((m = /^`([^`]+)`/.exec(rest))) buf += m[1];
    else if ((m = /^!?\[((?:\\.|[^\]\\])*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/.exec(rest))) {
      const href = safeUrl(m[2]);
      if (href && !m[0].startsWith("!")) add("link", m[1], { href });
      else {
        flush();
        out.push(...parseInline(m[1], marks));
      }
    } else {
      buf += src[i];
      i++;
      continue;
    }
    i += m[0].length;
  }
  flush();
  return out;
}

const paragraph = (src: string): DocNode => {
  const content = parseInline(src);
  return { type: "paragraph", ...(content.length ? { content } : {}) };
};
const LIST = /^(\s*)([-*+•]|\d{1,3}[.)])\s+(.*)$/;
const splitRow = (l: string) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());

/** `image` turns ![caption](path) into a block (old posts); without it a picture becomes an empty place with its caption as the hint. */
export function markdownToBlocks(source: string, opts: { kept?: DocNode[]; image?: (alt: string, src: string) => DocNode | null } = {}): DocNode[] {
  const lines = source.replace(/\r/g, "").replace(/\t/g, "    ").split("\n");
  const out: DocNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    const t = l.trim();
    let m: RegExpExecArray | null;
    if (!t) i++;
    else if ((m = /^\[\[KEEP:(\d+)\]\]$/.exec(t))) {
      const node = opts.kept?.[Number(m[1]) - 1];
      if (node) out.push(node);
      i++;
    } else if ((m = /^\[\[\s*(?:ảnh|anh|image|photo)\s*:\s*(.+?)\s*\]\]$/i.exec(t))) {
      out.push(figure({ hint: m[1].slice(0, 200) }));
      i++;
    } else if ((m = /^!\[([^\]]*)\]\(([^)\s]+)[^)]*\)$/.exec(t))) {
      out.push(opts.image?.(m[1], m[2]) ?? figure({ hint: m[1].slice(0, 200) }));
      i++;
    } else if ((m = /^(#{1,6})\s+(.+?)\s*#*$/.exec(t))) {
      out.push({ type: "heading", attrs: { level: m[1].length > 2 ? 3 : 2 }, content: parseInline(m[2].replace(/^\*\*(.+)\*\*$/, "$1")) });
      i++;
    } else if (/^([-*_])(\s*\1){2,}$/.test(t)) {
      out.push({ type: "horizontalRule" });
      i++;
    } else if (/^```/.test(t)) i++; // code fences have no block of their own: keep the lines as text
    else if (t.startsWith(">")) {
      const inner: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) inner.push(lines[i++].trim().replace(/^> ?/, ""));
      const tag = /^\[!(\w+)\]\s*$/.exec(inner[0] ?? "");
      if (tag) inner.shift();
      const content = markdownToBlocks(inner.join("\n"), opts);
      const tone = { TIP: "tip", WARNING: "warning", CAUTION: "warning", IMPORTANT: "warning" }[tag?.[1].toUpperCase() ?? ""] ?? "info";
      out.push({ type: tag ? "callout" : "blockquote", ...(tag ? { attrs: { tone } } : {}), content: content.length ? content : [paragraph("")] });
    } else if (t.includes("|") && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(lines[i + 1]?.trim() ?? "")) {
      const width = splitRow(t).length;
      const row = (cells: string[], type: string): DocNode => ({
        type: "tableRow",
        content: Array.from({ length: width }, (_, k) => ({ type, attrs: { colspan: 1, rowspan: 1 }, content: [paragraph(cells[k] ?? "")] })),
      });
      const rows = [row(splitRow(t), "tableHeader")];
      i += 2;
      while (i < lines.length && lines[i].trim().includes("|")) rows.push(row(splitRow(lines[i++]), "tableCell"));
      out.push({ type: "table", content: rows });
    } else if ((m = LIST.exec(l))) {
      const base = m[1].length;
      const ordered = /\d/.test(m[2]);
      const items: string[][] = [];
      const start = ordered ? parseInt(m[2]) : 1;
      while (i < lines.length) {
        const item = LIST.exec(lines[i]);
        const indent = /^\s*/.exec(lines[i])![0].length;
        if (item && item[1].length <= base + 1) {
          if (/\d/.test(item[2]) !== ordered || item[1].length < base) break;
          items.push([item[3]]);
        } else if (lines[i].trim() && indent > base) items.at(-1)!.push(lines[i].slice(Math.min(indent, base + 2 + (ordered ? 1 : 0))));
        else if (!lines[i].trim() && (LIST.exec(lines[i + 1] ?? "") || /^\s{2,}\S/.test(lines[i + 1] ?? ""))) items.at(-1)!.push("");
        else break;
        i++;
      }
      out.push({
        type: ordered ? "orderedList" : "bulletList",
        ...(ordered ? { attrs: { start } } : {}),
        content: items.map((it) => {
          const content = markdownToBlocks(it.join("\n"), opts);
          if (content[0]?.type !== "paragraph") content.unshift(paragraph(""));
          return { type: "listItem", content };
        }),
      });
    } else {
      const buf = [t];
      i++;
      while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|>|```|\[\[|!\[)/.test(lines[i].trim()) && !LIST.test(lines[i])) buf.push(lines[i++].trim());
      out.push(paragraph(buf.join("\n")));
    }
  }
  return out;
}

/** Did pasted plain text come from a Markdown source? */
export const looksLikeMarkdown = (v: string) => /^(#{1,4} \S|\s*[-*] \S|\d+\. \S|> \S|\|.+\|)/m.test(v) || /\*\*[^*\n]+\*\*/.test(v);

/** The AI may only use links it was given: any other address is dropped and its text kept. */
export function dropUnknownLinks(nodes: DocNode[], allowed: string): DocNode[] {
  const visit = (n: DocNode): DocNode => ({
    ...n,
    ...(n.marks ? { marks: n.marks.filter((m) => m.type !== "link" || allowed.includes(String(m.attrs?.href))) } : {}),
    ...(n.content ? { content: n.content.map(visit) } : {}),
  });
  return nodes.map(visit);
}

export const countPhotos = (nodes: DocNode[]) => {
  let n = 0;
  nodes.forEach((b) => walk(b, (x) => void (n += itemsOf(x).length)));
  return n;
};
