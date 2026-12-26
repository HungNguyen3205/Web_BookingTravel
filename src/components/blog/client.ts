import type { AssetView } from "@/lib/blog/types";

/** Browser side of /api/admin/blog. Every failure becomes an ApiError with a message a person can act on. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 0,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}
export const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Có lỗi ngoài dự kiến. Vui lòng thử lại.");
export const API = "/api/admin/blog";
const offline = () => new ApiError("network", "Không kết nối được máy chủ. Kiểm tra mạng rồi bấm Thử lại.");

function read(status: number, raw: string) {
  let data: { error?: { code: string; message: string } } | null = null;
  try {
    data = JSON.parse(raw);
  } catch {
    // an HTML error page from the host
  }
  if (status >= 200 && status < 300 && data) return data;
  const { code, message, ...extra } = data?.error ?? { code: "server", message: `Máy chủ đang bận hoặc gặp lỗi (${status}). Vui lòng thử lại.` };
  throw new ApiError(code, message, status, extra);
}

export async function call<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response;
  let raw: string;
  try {
    res = await fetch(`${API}/${path}`, { method, signal, cache: "no-store", ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) });
    raw = await res.text();
  } catch (e) {
    if (signal?.aborted) throw new ApiError("cancelled", "Đã hủy.");
    if (e instanceof ApiError) throw e;
    throw offline();
  }
  return read(res.status, raw) as T;
}

/** XMLHttpRequest because fetch cannot report upload progress. */
export function sendPhoto(siteId: string, file: File, progress: (share: number) => void = () => {}, signal?: AbortSignal): Promise<AssetView> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    form.set("file", file);
    xhr.open("POST", `${API}/sites/${siteId}/media`);
    xhr.timeout = 180_000;
    xhr.upload.onprogress = (e) => e.lengthComputable && progress(e.loaded / e.total);
    xhr.onload = () => {
      try {
        resolve(read(xhr.status, xhr.responseText) as unknown as AssetView);
      } catch (e) {
        reject(e);
      }
    };
    xhr.onerror = () => reject(offline());
    xhr.ontimeout = () => reject(new ApiError("network", "Mạng quá chậm nên ảnh chưa tải lên được."));
    signal?.addEventListener("abort", () => (xhr.abort(), reject(new ApiError("cancelled", "Đã hủy."))));
    xhr.send(form);
  });
}
export const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/avif,image/gif";
export const isPhoto = (f: File) => IMAGE_TYPES.split(",").includes(f.type);
export const photoUrl = (id: string, size: "lg" | "sm" = "lg") => `/blog-media/${id}/${size}.webp`;
export const when = (iso: string | Date) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
