"use client";

import { useRef, useState } from "react";
import { fullSizeSrc, ImageEditor, uploadEdited } from "@/components/admin/image-editor";
import { LibraryPickerButton } from "@/components/admin/media-library";
import { Button } from "@/components/admin/ui";
import { imgPath } from "@/lib/media-url";

type Props = { name: string; label: string; initial: string; error?: string; imageLabel: string };

export function BlogRichEditor({ name, label, initial, error, imageLabel }: Props) {
  const editor = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [savedRange, setSavedRange] = useState<Range | null>(null);
  /** the photo clicked in the text (outlined; its path in `pickedSrc`), and whether it is open in the crop editor */
  const picked = useRef<HTMLElement | null>(null);
  const [pickedSrc, setPickedSrc] = useState<string | null>(null);
  const [cropping, setCropping] = useState(false);
  const [cropError, setCropError] = useState<string | null>(null);

  function pickFigure(figure: HTMLElement | null) {
    if (picked.current && picked.current !== figure) picked.current.style.outline = "";
    if (figure) {
      figure.style.outline = "3px solid #c9a24a";
      figure.style.outlineOffset = "2px";
    }
    picked.current = figure;
    setPickedSrc(figure?.dataset.src ?? null);
  }

  async function saveCrop(edited: File) {
    const figure = picked.current;
    const original = figure?.dataset.src;
    if (!figure || !original) return;
    setBusy(true);
    setCropError(null);
    try {
      const { path } = await uploadEdited(edited, { label: imageLabel, original });
      figure.dataset.src = path;
      const image = figure.querySelector("img");
      if (image) image.src = imgPath(path);
      setPickedSrc(path);
      sync();
      setCropping(false);
    } catch (cause) {
      setCropError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function sync() {
    if (editor.current) setText(toMarkdown(editor.current));
  }

  function rememberSelection() {
    const selection = window.getSelection();
    if (selection?.rangeCount && editor.current?.contains(selection.anchorNode)) setSavedRange(selection.getRangeAt(0).cloneRange());
  }

  function focusSelection() {
    editor.current?.focus();
    if (savedRange && editor.current?.contains(savedRange.commonAncestorContainer)) {
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(savedRange);
    }
  }

  function command(name: string, value?: string) {
    focusSelection();
    document.execCommand(name, false, value);
    sync();
    rememberSelection();
  }

  function addLink() {
    const url = window.prompt("Nhập đường dẫn (https://… hoặc /vi/…):", "https://");
    if (!url) return;
    if (!/^(https?:\/\/|\/(?!\/)|mailto:|tel:)/i.test(url)) return setProblem("Đường dẫn cần bắt đầu bằng https://, /, mailto: hoặc tel:.");
    command("createLink", url);
    setProblem(null);
  }

  function insertPhotos(paths: string[]) {
    if (!paths.length) return;
    focusSelection();
    for (const path of paths) {
      const src = imgPath(path);
      if (!src.startsWith("/")) continue;
      const figure = document.createElement("figure");
      figure.contentEditable = "false";
      figure.dataset.src = path;
      const image = document.createElement("img");
      image.src = src;
      image.alt = "";
      image.className = "max-h-80 w-full rounded-lg object-contain";
      figure.append(image);
      const selection = window.getSelection();
      if (selection?.rangeCount) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(figure);
        const paragraph = document.createElement("p");
        paragraph.append(document.createElement("br"));
        figure.after(paragraph);
        range.setStart(paragraph, 0);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      } else editor.current?.append(figure);
    }
    sync();
  }

  async function uploadPhotos(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    setProblem(null);
    try {
      const paths: string[] = [];
      for (const picked of files) {
        const data = new FormData();
        data.set("kind", "image");
        data.set("file", picked);
        if (imageLabel) data.set("label", imageLabel);
        const res = await fetch("/api/admin/upload", { method: "POST", body: data });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || typeof json.path !== "string") throw new Error(`${picked.name}: ${json.error ?? "không tải được ảnh."}`);
        paths.push(json.path);
      }
      insertPhotos(paths);
    } catch (cause) {
      setProblem((cause as Error).message);
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }

  const tools = [
    { title: "Đoạn văn", label: "Đoạn", cmd: "formatBlock", value: "p" },
    { title: "Tiêu đề lớn", label: "H2", cmd: "formatBlock", value: "h2" },
    { title: "Tiêu đề nhỏ", label: "H3", cmd: "formatBlock", value: "h3" },
    { title: "Chữ đậm (Ctrl+B)", label: "B", cmd: "bold" },
    { title: "Chữ nghiêng (Ctrl+I)", label: "I", cmd: "italic" },
    { title: "Gạch chân (Ctrl+U)", label: "U̲", cmd: "underline" },
    { title: "Gạch ngang", label: "S̶", cmd: "strikeThrough" },
    { title: "Danh sách dấu chấm", label: "• Danh sách", cmd: "insertUnorderedList" },
    { title: "Danh sách số", label: "1. Danh sách", cmd: "insertOrderedList" },
    { title: "Trích dẫn", label: "❝ Trích dẫn", cmd: "formatBlock", value: "blockquote" },
    { title: "Hoàn tác", label: "↶", cmd: "undo" },
    { title: "Làm lại", label: "↷", cmd: "redo" },
  ];

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-medium uppercase tracking-wider text-muted" htmlFor={`${name}-editor`}>{label}</label>
      <div className="overflow-hidden rounded-2xl border border-line bg-white focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/20">
        <div className="flex flex-wrap items-center gap-1 border-b border-line bg-ivory/60 p-2" role="toolbar" aria-label="Định dạng nội dung">
          {tools.map((tool) => (
            <button key={tool.title} type="button" title={tool.title} onMouseDown={(event) => event.preventDefault()} onClick={() => command(tool.cmd, tool.value)} className="min-h-9 rounded-lg px-2.5 text-sm font-medium text-ink hover:bg-white hover:shadow-sm focus-visible:outline-2 focus-visible:outline-gold">
              {tool.label}
            </button>
          ))}
          <button type="button" title="Chèn liên kết" onMouseDown={(event) => event.preventDefault()} onClick={addLink} className="min-h-9 rounded-lg px-2.5 text-sm font-medium text-ink hover:bg-white hover:shadow-sm focus-visible:outline-2 focus-visible:outline-gold">🔗 Link</button>
          <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="hidden" onChange={(event) => uploadPhotos([...(event.target.files ?? [])])} />
          <Button type="button" variant="secondary" disabled={busy} onClick={() => file.current?.click()}>{busy ? "Đang tải ảnh…" : "＋ Ảnh"}</Button>
          <LibraryPickerButton accept="image" multiple label="📚 Ảnh từ kho" onPick={insertPhotos} />
          <Button type="button" variant="ghost" disabled={busy || !pickedSrc} title="Bấm vào một ảnh trong bài trước, rồi bấm nút này" onClick={() => (setCropError(null), setCropping(true))}>
            ✂️ Cắt ảnh
          </Button>
        </div>
        <div id={`${name}-editor`} ref={editor} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label} onInput={sync} onKeyUp={rememberSelection} onMouseUp={rememberSelection} onBlur={sync} onClick={(event) => pickFigure((event.target as HTMLElement).closest<HTMLElement>("figure[data-src]"))} onDoubleClick={(event) => {
          const figure = (event.target as HTMLElement).closest("figure[data-src]");
          if (!figure) return;
          const caption = window.prompt("Chú thích ảnh:", figure.querySelector("figcaption")?.textContent ?? "");
          if (caption === null) return;
          let label = figure.querySelector("figcaption");
          if (!label) { label = document.createElement("figcaption"); figure.append(label); }
          label.textContent = caption;
          sync();
        }} className="blog-rich-editor min-h-80 p-5 text-base leading-7 text-ink outline-none sm:p-7" dangerouslySetInnerHTML={{ __html: fromMarkdown(initial) }} />
      </div>
      <textarea hidden name={name} value={text} readOnly />
      {error && <span className="text-xs text-rose-700">{error}</span>}
      {problem && <span className="text-xs text-rose-700">{problem}</span>}
      <p className="text-xs text-muted">Chọn chữ rồi bấm nút định dạng. Nhấp đúp ảnh để sửa chú thích; bấm vào ảnh rồi bấm “✂️ Cắt ảnh” để cắt / chỉnh.</p>
      {cropping && pickedSrc && (
        <ImageEditor src={fullSizeSrc(pickedSrc)} name={imageLabel} busy={busy} error={cropError} onCancel={() => setCropping(false)} onSave={saveCrop} />
      )}
    </div>
  );
}

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const safeUrl = (value: string) => /^(https?:\/\/|\/(?!\/)|mailto:|tel:)/i.test(value);

function inlineHtml(value: string) {
  return escapeHtml(value)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, url: string) => safeUrl(url) ? `<a href="${escapeHtml(url)}">${label}</a>` : label)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\+\+([^+]+)\+\+/g, "<u>$1</u>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>");
}

function fromMarkdown(markdown: string) {
  return markdown.replace(/\r/g, "").split(/\n{2,}/).map((raw) => {
    const block = raw.trim();
    if (!block) return "";
    const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(block);
    if (image && imgPath(image[2]).startsWith("/")) return `<figure contenteditable="false" data-src="${escapeHtml(image[2])}"><img src="${escapeHtml(imgPath(image[2]))}" alt="${escapeHtml(image[1])}" class="max-h-80 w-full rounded-lg object-contain"><figcaption>${escapeHtml(image[1])}</figcaption></figure>`;
    if (block.startsWith("### ")) return `<h3>${inlineHtml(block.slice(4))}</h3>`;
    if (block.startsWith("## ")) return `<h2>${inlineHtml(block.slice(3))}</h2>`;
    const lines = block.split("\n");
    if (lines.every((line) => /^[-*] /.test(line))) return `<ul>${lines.map((line) => `<li>${inlineHtml(line.slice(2))}</li>`).join("")}</ul>`;
    if (lines.every((line) => /^\d+[.)] /.test(line))) return `<ol>${lines.map((line) => `<li>${inlineHtml(line.replace(/^\d+[.)] /, ""))}</li>`).join("")}</ol>`;
    if (lines.every((line) => line.startsWith(">"))) return `<blockquote>${inlineHtml(lines.map((line) => line.replace(/^> ?/, "")).join(" "))}</blockquote>`;
    return `<p>${lines.map(inlineHtml).join("<br>")}</p>`;
  }).join("");
}

function inlineMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof HTMLElement)) return "";
  const value = [...node.childNodes].map(inlineMarkdown).join("");
  switch (node.tagName) {
    case "B": case "STRONG": return `**${value}**`;
    case "I": case "EM": return `*${value}*`;
    case "U": return `++${value}++`;
    case "S": case "STRIKE": case "DEL": return `~~${value}~~`;
    case "A": return safeUrl(node.getAttribute("href") ?? "") ? `[${value}](${node.getAttribute("href")})` : value;
    case "BR": return "\n";
    default: return value;
  }
}

function toMarkdown(root: HTMLElement) {
  const blocks: string[] = [];
  for (const node of root.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (text) blocks.push(text);
      continue;
    }
    if (!(node instanceof HTMLElement)) continue;
    const value = inlineMarkdown(node).trim();
    switch (node.tagName) {
      case "FIGURE": {
        const src = node.dataset.src;
        if (src) blocks.push(`![${node.querySelector("figcaption")?.textContent ?? ""}](${src})`);
        break;
      }
      case "H2": blocks.push(`## ${value}`); break;
      case "H3": blocks.push(`### ${value}`); break;
      case "UL": blocks.push([...node.querySelectorAll(":scope > li")].map((li) => `- ${inlineMarkdown(li).trim()}`).join("\n")); break;
      case "OL": blocks.push([...node.querySelectorAll(":scope > li")].map((li, index) => `${index + 1}. ${inlineMarkdown(li).trim()}`).join("\n")); break;
      case "BLOCKQUOTE": blocks.push(`> ${value.replace(/\n/g, " ")}`); break;
      default: if (value) blocks.push(value);
    }
  }
  return blocks.filter(Boolean).join("\n\n");
}
