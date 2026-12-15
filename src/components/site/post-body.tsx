import Link from "next/link";
import type { ReactNode } from "react";
import { imgPath } from "@/lib/media-url";

/**
 * Blog text → page. The admin writes plain text with a few marks; nothing is ever inserted as raw HTML.
 *   ## Heading        ### Smaller heading
 *   - list item       1. numbered item
 *   > quote
 *   ![caption](/media/…webp)      a photo on its own line
 *   **bold**   [text](https://link or /vi/tours)
 * A blank line starts a new paragraph.
 */
export function PostBody({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="gb-body">
      {blocks.map((raw, i) => {
        const block = raw.trim();
        if (!block) return null;
        const lines = block.split("\n").map((l) => l.trim());
        const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(block);
        if (image && safeSrc(image[2])) {
          return (
            <figure key={i}>
              {/* eslint-disable-next-line @next/next/no-img-element -- database photo, already a sized WebP */}
              <img src={imgPath(image[2])} alt={image[1]} loading="lazy" decoding="async" />
              {image[1] && <figcaption>{image[1]}</figcaption>}
            </figure>
          );
        }
        if (block.startsWith("### ")) return <h3 key={i}>{inline(block.slice(4))}</h3>;
        if (block.startsWith("## ")) return <h2 key={i}>{inline(block.slice(3))}</h2>;
        if (lines.every((l) => /^[-*]\s+/.test(l))) return <ul key={i}>{lines.map((l, k) => <li key={k}>{inline(l.replace(/^[-*]\s+/, ""))}</li>)}</ul>;
        if (lines.every((l) => /^\d+[.)]\s+/.test(l))) return <ol key={i}>{lines.map((l, k) => <li key={k}>{inline(l.replace(/^\d+[.)]\s+/, ""))}</li>)}</ol>;
        if (lines.every((l) => l.startsWith(">"))) return <blockquote key={i}>{inline(lines.map((l) => l.replace(/^>\s?/, "")).join(" "))}</blockquote>;
        return (
          <p key={i}>
            {lines.map((l, k) => (
              <span key={k}>
                {k > 0 && <br />}
                {inline(l)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

const safeSrc = (src: string) => /^(\/(?!\/)|https:\/\/)/.test(src) || /^[\w-]+(\/[\w.-]+)+$/.test(src);
const safeHref = (url: string) => /^(https?:\/\/|\/(?!\/)|mailto:|tel:)/.test(url);

/** Safe inline formatting and links inside a line. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const mark = /\*\*([^*]+)\*\*|\*([^*]+)\*|\+\+([^+]+)\+\+|~~([^~]+)~~|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (let m = mark.exec(text); m; m = mark.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={m.index}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={m.index}>{m[2]}</em>);
    else if (m[3]) out.push(<u key={m.index}>{m[3]}</u>);
    else if (m[4]) out.push(<s key={m.index}>{m[4]}</s>);
    else if (safeHref(m[6]))
      out.push(
        m[6].startsWith("/") ? (
          <Link key={m.index} href={m[6]}>
            {m[5]}
          </Link>
        ) : (
          <a key={m.index} href={m[6]} target="_blank" rel="noopener">
            {m[5]}
          </a>
        ),
      );
    else out.push(m[5]);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
