import { headings, plainText, safeUrl, type DocNode, type FigureAttrs, type GalleryItem, type Heading } from "./doc";

/**
 * The only way a document becomes HTML. Preview, the website, the API and the exported file all call it, so photos,
 * captions, tables and buttons come out in the same order and layout everywhere. Every piece of text is escaped and every
 * URL checked again here: nothing the editor, an API client or the AI wrote is ever printed as raw HTML.
 */
export type RenderAsset = { src: string; small?: string | null; width: number; height: number; smWidth?: number };
export type RenderOptions = { asset: (id: string) => RenderAsset | null; toc?: boolean; tocTitle?: string };

export const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const TAGS: Record<string, string> = { bold: "strong", italic: "em", underline: "u", strike: "s" };

function inline(nodes: DocNode[] | undefined): string {
  return (nodes ?? [])
    .map((n) => {
      if (n.type === "hardBreak") return "<br>";
      if (n.type !== "text") return "";
      let html = esc(n.text ?? "");
      for (const m of n.marks ?? []) if (TAGS[m.type]) html = `<${TAGS[m.type]}>${html}</${TAGS[m.type]}>`;
      const href = safeUrl(n.marks?.find((m) => m.type === "link")?.attrs?.href);
      if (href) html = `<a href="${esc(href)}"${/^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${html}</a>`;
      return html;
    })
    .join("");
}

const frame = (a: { ratio?: string; fit?: string; focus?: string }) =>
  a.ratio && a.ratio !== "auto" ? ` dbs-r-${a.ratio.replace(":", "x")}${a.fit === "contain" ? " dbs-contain" : ""}${a.focus && a.focus !== "center" ? ` dbs-fo-${a.focus}` : ""}` : "";
/** Class names of a photo; the editor's own photo view uses the same function. */
export const figureClass = (a: Partial<FigureAttrs>) => `dbs-fig dbs-w-${a.width ?? 100} dbs-al-${a.align ?? "center"}${frame(a)}`;
export const itemClass = (g: { ratio?: string; fit?: string }) => `dbs-fig${frame(g)}`;

function picture(item: GalleryItem, cls: string, share: number, o: RenderOptions) {
  const asset = item.assetId ? o.asset(item.assetId) : null;
  if (!asset) return ""; // an empty place is only a note for the editor
  const srcset = asset.small && asset.smWidth ? ` srcset="${esc(asset.small)} ${asset.smWidth}w, ${esc(asset.src)} ${asset.width}w" sizes="(max-width: 640px) 100vw, ${Math.round(820 * share)}px"` : "";
  return `<figure class="${cls}"><img src="${esc(asset.src)}"${srcset} width="${asset.width}" height="${asset.height}" alt="${esc(item.alt)}" loading="lazy" decoding="async">${item.caption ? `<figcaption>${esc(item.caption)}</figcaption>` : ""}</figure>`;
}

function blocks(nodes: DocNode[] | undefined, o: RenderOptions, ids: Heading[]): string {
  return (nodes ?? []).map((n) => block(n, o, ids)).filter(Boolean).join("\n");
}

function block(n: DocNode, o: RenderOptions, ids: Heading[]): string {
  const a = n.attrs ?? {};
  switch (n.type) {
    case "paragraph": {
      const html = inline(n.content);
      return html.trim() ? `<p>${html}</p>` : "";
    }
    case "heading": {
      if (!plainText(n).trim()) return "";
      const tag = a.level === 3 ? "h3" : "h2";
      return `<${tag} id="${esc(ids.shift()?.id ?? "")}">${inline(n.content)}</${tag}>`;
    }
    case "bulletList":
      return `<ul>${(n.content ?? []).map((i) => `<li>${blocks(i.content, o, ids)}</li>`).join("")}</ul>`;
    case "orderedList":
      return `<ol${a.start && a.start !== 1 ? ` start="${Number(a.start)}"` : ""}>${(n.content ?? []).map((i) => `<li>${blocks(i.content, o, ids)}</li>`).join("")}</ol>`;
    case "blockquote":
      return `<blockquote>${blocks(n.content, o, ids)}</blockquote>`;
    case "callout":
      return `<aside class="dbs-callout dbs-tone-${a.tone === "tip" || a.tone === "warning" ? a.tone : "info"}">${blocks(n.content, o, ids)}</aside>`;
    case "table":
      return `<div class="dbs-table"><table><tbody>${(n.content ?? [])
        .map(
          (r) =>
            `<tr>${(r.content ?? [])
              .map((c) => {
                const tag = c.type === "tableHeader" ? "th" : "td";
                const span = (["colspan", "rowspan"] as const).map((k) => (Number(c.attrs?.[k]) > 1 ? ` ${k}="${Number(c.attrs?.[k])}"` : "")).join("");
                return `<${tag}${span}>${blocks(c.content, o, ids)}</${tag}>`;
              })
              .join("")}</tr>`,
        )
        .join("")}</tbody></table></div>`;
    case "horizontalRule":
      return "<hr>";
    case "figure":
      return picture(a as unknown as GalleryItem, figureClass(a), Number(a.width ?? 100) / 100, o);
    case "gallery": {
      const html = ((a.items as GalleryItem[]) ?? []).map((i) => picture(i, itemClass(a), 1 / Number(a.columns ?? 2), o)).join("");
      return html ? `<div class="dbs-gallery dbs-cols-${a.columns === 3 ? 3 : 2}">${html}</div>` : "";
    }
    case "cta": {
      const url = safeUrl(a.url);
      const label = String(a.label ?? "").trim();
      if (!url || !label) return "";
      return `<div class="dbs-cta dbs-ta-${esc(String(a.align ?? "center"))}">${a.note ? `<p>${esc(String(a.note))}</p>` : ""}<a class="dbs-btn" href="${esc(url)}">${esc(label)}</a></div>`;
    }
    default:
      return "";
  }
}

/** Long articles (three headings or more) get a table of contents built from their H2/H3. */
export function tocHtml(list: Heading[], title = "Mục lục") {
  if (list.length < 3) return "";
  let html = "";
  let open = false;
  for (const [i, h] of list.entries()) {
    const link = `<a href="#${esc(h.id)}">${esc(h.text)}</a>`;
    if (h.level === 3 && i > 0) {
      html += `${open ? "" : "<ol>"}<li>${link}</li>`;
      open = true;
    } else {
      if (open) html += "</ol>";
      open = false;
      html += `${i ? "</li>" : ""}<li>${link}`;
    }
  }
  return `<nav class="dbs-toc" aria-label="${esc(title)}"><p class="dbs-toc-title">${esc(title)}</p><ol>${html}${open ? "</ol>" : ""}</li></ol></nav>`;
}

/** `<div class="dbs-article">…</div>` — body only: the title is a separate field and becomes the page's H1. */
export function renderBody(doc: DocNode, o: RenderOptions): string {
  const list = headings(doc);
  return `<div class="dbs-article">${o.toc ? tocHtml(list, o.tocTitle) : ""}<div class="dbs-content">\n${blocks(doc.content, o, [...list])}\n</div></div>`;
}
