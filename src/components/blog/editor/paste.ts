import { figure } from "@/lib/blog/doc";

/** Turns pasted HTML (Word, Google Docs, AI tools, web pages) into clean structure before the editor reads it. Runs in the browser. */
export type PastedPhoto = { slotId: string; file: File };

const dataFile = (src: string): File | null => {
  const m = /^data:(image\/(?:png|jpeg|webp|gif|avif));base64,([a-z0-9+/=\s]+)$/i.exec(src);
  if (!m) return null;
  try {
    const bytes = Uint8Array.from(atob(m[2].replace(/\s/g, "")), (c) => c.charCodeAt(0));
    return new File([bytes], `anh-dan.${m[1].split("/")[1]}`, { type: m[1] });
  } catch {
    return null;
  }
};

const rename = (el: Element, tag: string) => {
  const next = el.ownerDocument.createElement(tag);
  next.append(...el.childNodes);
  el.replaceWith(next);
  return next;
};

/** Word writes lists as paragraphs with "mso-list:l0 level2" and a fake bullet. */
function wordLists(root: Element) {
  const level = (el: Element) => Number(/mso-list:[^;"]*level(\d)/i.exec(el.getAttribute("style") ?? "")?.[1] ?? 0);
  const items = [...root.querySelectorAll("p")].filter(level);
  const done = new Set<Element>();
  for (const start of items) {
    if (done.has(start)) continue;
    const run: Element[] = [];
    for (let el: Element | null = start; el && el.tagName === "P" && level(el); el = el.nextElementSibling) run.push(el);
    const holder = root.ownerDocument.createElement("div");
    start.before(holder);
    const stack: { level: number; list: Element }[] = [];
    for (const p of run) {
      done.add(p);
      const lv = level(p);
      const marker = p.querySelector('[style*="mso-list:Ignore" i], [style*="mso-list: Ignore" i]');
      const tag = /^\s*(\d+|[a-z]|[ivx]+)[.)]/i.test(marker?.textContent ?? "") ? "ol" : "ul";
      marker?.remove();
      while (stack.length && stack.at(-1)!.level > lv) stack.pop();
      if (!stack.length || stack.at(-1)!.level < lv) {
        const list = root.ownerDocument.createElement(tag);
        (stack.at(-1)?.list.lastElementChild ?? holder).append(list);
        stack.push({ level: lv, list });
      }
      const li = root.ownerDocument.createElement("li");
      const inner = root.ownerDocument.createElement("p");
      inner.append(...p.childNodes);
      li.append(inner);
      stack.at(-1)!.list.append(li);
      p.remove();
    }
    holder.replaceWith(...holder.childNodes);
  }
}

export function cleanPaste(html: string): { html: string; photos: PastedPhoto[] } {
  const photos: PastedPhoto[] = [];
  // copied inside this editor: already in our own shape
  if (/data-pm-slice/.test(html)) return { html, photos };
  const dom = new DOMParser().parseFromString(html.replace(/<!--\[if[\s\S]*?<!\[endif\]-->/gi, "").replace(/<\/?o:p[^>]*>/gi, ""), "text/html");
  const root = dom.body;
  root.querySelectorAll("script,style,meta,link,title,iframe,object,embed,form,input,button,svg,template,noscript").forEach((el) => el.remove());
  // Google Docs wraps everything in <b style="font-weight:normal">
  root.querySelectorAll('b[id^="docs-internal-guid"], b[style*="font-weight:normal"]').forEach((b) => b.replaceWith(...b.childNodes));
  // formatting written as styles
  root.querySelectorAll<HTMLElement>("span[style]").forEach((s) => {
    if (s.closest("h1,h2,h3,h4,h5,h6")) return;
    const st = s.style;
    const wrap = (tag: string) => {
      const el = dom.createElement(tag);
      el.append(...s.childNodes);
      s.append(el);
    };
    if (st.fontWeight === "bold" || Number(st.fontWeight) >= 600) wrap("strong");
    if (st.fontStyle === "italic") wrap("em");
    if (/underline/.test(st.textDecoration || st.textDecorationLine) && !s.closest("a") && !s.querySelector("a")) wrap("u");
  });
  wordLists(root);
  // the title is a separate field: pasted H1 becomes a section heading; H4–H6 the smaller one
  root.querySelectorAll("h1").forEach((h) => rename(h, "h2"));
  root.querySelectorAll("h4,h5,h6").forEach((h) => rename(h, "h3"));
  root.querySelectorAll("h2 b, h2 strong, h3 b, h3 strong").forEach((b) => b.replaceWith(...b.childNodes));
  root.querySelectorAll("img").forEach((img) => {
    const src = img.getAttribute("src") ?? "";
    const w = Number(img.getAttribute("width") ?? 99);
    if (w < 8) return img.remove(); // tracking pixel
    const file = dataFile(src);
    const alt = (img.getAttribute("alt") ?? "").trim().slice(0, 200);
    const node = figure({ alt, hint: file ? "Đang tải ảnh vừa dán" : `Ảnh từ tài liệu gốc${alt ? `: ${alt}` : ""} — chọn lại ảnh` });
    if (file) photos.push({ slotId: node.attrs!.slotId as string, file });
    const el = dom.createElement("div");
    el.setAttribute("data-dbs", "figure");
    el.setAttribute("data-attrs", JSON.stringify(node.attrs));
    // a block cannot live inside a paragraph: close the paragraph around it
    const p = img.closest("p,h2,h3,a,span,figure");
    const block = img.closest("p,h2,h3,figure") ?? p;
    if (!block) return img.replaceWith(el);
    const range = dom.createRange();
    range.setStartBefore(block);
    range.setEndBefore(img);
    const before = range.extractContents();
    img.remove();
    block.before(before, el);
    if (!block.textContent?.trim() && !block.querySelector("img,[data-dbs]")) block.remove();
  });
  root.querySelectorAll("p,span").forEach((el) => {
    if (!el.textContent?.replace(/\u00a0/g, " ").trim() && !el.querySelector("br,img,[data-dbs]")) el.remove();
  });
  root.querySelectorAll("*").forEach((el) => {
    for (const { name } of [...el.attributes]) if (!["href", "colspan", "rowspan", "start", "data-dbs", "data-attrs"].includes(name) && !(name === "class" && el.tagName === "ASIDE")) el.removeAttribute(name);
  });
  return { html: root.innerHTML, photos };
}
