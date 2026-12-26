import { BlogError } from "./access";
import type { Site } from "./access";
import { MAX_IMAGE_BYTES } from "./media";

/** Small helpers shared by the studio API and the public API. */
export const json = (data: unknown, init: ResponseInit = {}) => Response.json(data, { ...init, headers: { "cache-control": "no-store", ...init.headers } });

export function errorResponse(e: unknown) {
  if (e instanceof BlogError) return json({ error: { code: e.code, message: e.message, ...e.extra } }, { status: e.status });
  console.error("blog studio", e);
  return json({ error: { code: "server_error", message: "Máy chủ gặp lỗi. Nội dung đang soạn vẫn ở trên màn hình — vui lòng thử lại." } }, { status: 500 });
}

export async function body(request: Request, max = 4 * 1024 * 1024): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > max) throw new BlogError(413, "too_large", "Dữ liệu gửi lên quá lớn.");
  try {
    const data = raw ? JSON.parse(raw) : {};
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    // answered below
  }
  throw new BlogError(400, "bad_json", "Dữ liệu gửi lên không phải JSON hợp lệ.");
}

export async function upload(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES + 1024 * 1024) throw new BlogError(413, "too_large", "Ảnh quá lớn (tối đa 20 MB).");
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new BlogError(422, "no_file", "Chưa có file ảnh (trường “file”).");
  if (file.size > MAX_IMAGE_BYTES) throw new BlogError(413, "too_large", "Ảnh quá lớn (tối đa 20 MB).");
  return { bytes: new Uint8Array(await file.arrayBuffer()), name: file.name, alt: String(form?.get("alt") ?? "") };
}

/** What the caller does after a change went public: refresh this site's cache, send the webhook. */
export type Hooks = { changed: (site: Site, delivery: string | null) => void };

export const pageOf = (p: URLSearchParams, max = 100, fallback = 20) => ({
  page: Math.max(1, Math.floor(Number(p.get("page")) || 1)),
  perPage: Math.min(max, Math.max(1, Math.floor(Number(p.get("perPage")) || fallback))),
});
