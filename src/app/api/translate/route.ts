import { translate, TranslationError, type TranslationItem } from "@/lib/translation";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try { if (new URL(origin).host !== request.headers.get("host")) return Response.json({ error: "Invalid origin" }, { status: 403 }); }
    catch { return Response.json({ error: "Invalid origin" }, { status: 403 }); }
  }
  if (Number(request.headers.get("content-length") || 0) > 32000) return Response.json({ error: "Request too large" }, { status: 413 });
  let body: { source?: unknown; target?: unknown; items?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 32000) return Response.json({ error: "Request too large" }, { status: 413 });
    body = JSON.parse(raw);
  }
  catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const { source, target, items } = body;
  if (!(["vi", "en", "ko"].includes(source as string) && ["vi", "en", "ko"].includes(target as string)) || source === target ||
      !Array.isArray(items) || items.length < 1 || items.length > 20 ||
      !items.every((item): item is TranslationItem => item && typeof item.id === "string" && /^[\w-]{1,80}$/.test(item.id) && typeof item.text === "string" && item.text.trim().length > 0 && item.text.length <= 6000 && !/[<>]/.test(item.text)) ||
      new Set(items.map((item) => item.id)).size !== items.length || JSON.stringify(items).length > 30000) {
    return Response.json({ error: "Invalid translation request" }, { status: 400 });
  }
  try {
    return Response.json({ items: await translate(source as string, target as string, items) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error instanceof TranslationError ? error.code : "unavailable";
    return Response.json({ error: code }, { status: code === "quota" ? 429 : code === "config" ? 503 : 502, headers: { "Cache-Control": "no-store" } });
  }
}
