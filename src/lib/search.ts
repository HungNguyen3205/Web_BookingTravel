/** Client-safe helpers for the site search (hero search box and the ?q= filter on /tours). */

export type SearchKind = "place" | "tour" | "service";
export type SearchItem = { kind: SearchKind; title: string; sub: string; href: string; image: string | null; text: string };

/** Lower-case, strip Vietnamese accents (đ → d) so "da nang", "Đà Nẵng" and "DA NANG" all match. */
export function fold(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
}

/** True when every word of the query appears somewhere in the text. */
export function matches(text: string, query: string) {
  const words = fold(query).split(" ").filter(Boolean);
  if (!words.length) return true;
  const hay = fold(text);
  return words.every((w) => hay.includes(w));
}
