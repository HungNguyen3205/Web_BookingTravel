import type { DocNode } from "@/lib/blog/doc";
import { Icon } from "./icons";

/** A template at a glance: its headings, photo places, notes and buttons in order. */
export function Outline({ doc }: { doc: DocNode }) {
  const words = (n: DocNode): string => n.text ?? (n.content ?? []).map(words).join(" ");
  return (
    <div className="bs-outline">
      {doc.content?.map((n, i) => {
        if (n.type === "figure" || n.type === "gallery")
          return (
            <p key={i} className="is-photo">
              <Icon name="photo" size={18} /> {String(n.attrs?.hint || "Vị trí ảnh")}
            </p>
          );
        if (n.type === "cta")
          return (
            <p key={i} className="is-button">
              {String(n.attrs?.label || "Nút liên hệ")}
            </p>
          );
        if (n.type === "heading") return n.attrs?.level === 3 ? <h4 key={i}>{words(n)}</h4> : <h3 key={i}>{words(n)}</h3>;
        return (
          <p key={i} className={n.type === "callout" ? "is-note" : ""}>
            {n.type === "table" ? "Bảng: " : ""}
            {words(n)}
          </p>
        );
      })}
    </div>
  );
}
