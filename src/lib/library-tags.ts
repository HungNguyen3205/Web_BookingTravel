/**
 * Tags of Admin → Kho ảnh & video, shared by the server and the browser.
 * "Biển,  Hội An ; biển" → ["biển", "hội an"]: trimmed, lower case, one space, no duplicates.
 */
export const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 40;

/** Photos with this tag fill the "about" collage on the home page (newest four, see lib/about-photos.ts). */
export const HOME_ABOUT_TAG = "trang chủ";

export function normalizeTags(input: string | readonly string[] | null | undefined): string[] {
  const parts = typeof input === "string" ? input.split(/[,;\n]/) : (input ?? []);
  const out: string[] = [];
  for (const raw of parts) {
    const tag = String(raw).replace(/^#/, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi").slice(0, MAX_TAG_LENGTH);
    if (tag && !out.includes(tag)) out.push(tag);
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

/** "/media/0123456789abcdef/x.webp" → "0123456789abcdef" (null for files in /public or links). */
export const mediaIdOf = (path: string) => /^\/media\/([0-9a-f]{16})\//.exec(path)?.[1] ?? null;
