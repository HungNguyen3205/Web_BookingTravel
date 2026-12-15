"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

/** Translates marked text nodes after a language switch; HTML and links stay in place. */
export function AutoTranslate({ source, target, allText = false, children }: {
  source: Locale;
  target: Locale;
  allText?: boolean;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  useEffect(() => {
    if (!root.current) return;
    const nodes: { node: Text; source: Locale }[] = [];
    const walker = document.createTreeWalker(root.current, NodeFilter.SHOW_TEXT);
    while (walker.nextNode() && nodes.length < 120) {
      const node = walker.currentNode as Text;
      const parent = node.parentElement;
      if (!parent || !node.textContent?.trim() || parent.closest("script, style, [translate='no']")) continue;
      if (!allText && !parent.closest("[data-auto-translate]")) continue;
      const origin = (parent.closest("[data-translate-source]")?.getAttribute("data-translate-source") || source) as Locale;
      if (origin !== target) nodes.push({ node, source: origin });
    }
    if (!nodes.length) return;
    const original = nodes.map(({ node }) => node.textContent || "");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    queueMicrotask(() => { if (!controller.signal.aborted) setStatus("loading"); });
    (async () => {
      try {
        for (const origin of [...new Set(nodes.map((entry) => entry.source))]) {
          const indexes = nodes.map((entry, index) => entry.source === origin ? index : -1).filter((index) => index >= 0);
          for (let start = 0; start < indexes.length;) {
          const chunk: number[] = [];
          let chars = 0;
          while (start < indexes.length && chunk.length < 20 && original[indexes[start]].length <= 6000 && chars + original[indexes[start]].length <= 16000) {
            chunk.push(indexes[start]);
            chars += original[indexes[start]].length;
            start++;
          }
          if (!chunk.length) throw new Error("text too long");
          const batch = chunk.map((index) => ({ id: String(index), text: original[index] }));
          const response = await fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ source: origin, target, items: batch }), signal: controller.signal });
          if (!response.ok) throw new Error("translation failed");
          const result: unknown = await response.json();
          if (!result || typeof result !== "object" || !("items" in result) || !Array.isArray(result.items) || result.items.length !== batch.length) throw new Error("invalid translation");
          const byId = new Map(result.items.map((item: { id: string; text: string }) => [item.id, item.text]));
          for (const item of batch) {
            const translated = byId.get(item.id);
            if (typeof translated !== "string" || !translated.trim()) throw new Error("invalid translation");
            nodes[Number(item.id)].node.textContent = translated;
          }
          }
        }
        setStatus("idle");
      } catch {
        nodes.forEach(({ node }, index) => { node.textContent = original[index]; });
        setStatus("error");
      } finally { window.clearTimeout(timeout); }
    })();
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, [source, target, allText]);
  return <div ref={root} className="auto-translate" style={{ display: "contents" }}>
    {status !== "idle" && <p role="status" className="auto-translate-status">{status === "loading" ? (target === "vi" ? "Đang dịch…" : target === "ko" ? "번역 중…" : "Translating…") : (target === "vi" ? "Không thể dịch lúc này; đang hiển thị bản gốc." : target === "ko" ? "번역할 수 없어 원문을 표시합니다." : "Translation unavailable; showing original text.")}</p>}
    {children}
  </div>;
}
