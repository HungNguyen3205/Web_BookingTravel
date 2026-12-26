import { createHash, createHmac } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";

/** Where the bytes of the studio's photos live. Add a provider by writing one more adapter. */
export interface Storage {
  name: "local" | "s3";
  put(key: string, bytes: Uint8Array, mime: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  remove(key: string): Promise<void>;
}

/** Files beside the database (outside the app folder), so a deploy never deletes them. Override with BLOG_MEDIA_DIR. */
export const mediaDir = () => resolve(process.env.BLOG_MEDIA_DIR || join(dirname(process.env.PGLITE_DIR ?? "./data/pglite"), "blog-media"));

const local: Storage = {
  name: "local",
  async put(key, bytes) {
    const file = pathOf(key);
    await mkdir(dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await writeFile(tmp, bytes);
    await rename(tmp, file); // never a half-written picture
  },
  async get(key) {
    try {
      return new Uint8Array(await readFile(pathOf(key)));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  },
  remove: (key) => rm(pathOf(key), { force: true }),
};
function pathOf(key: string) {
  const root = mediaDir();
  const file = resolve(root, key);
  if (!file.startsWith(root + sep)) throw new Error("bad storage key");
  return file;
}

const sha = (v: Uint8Array | string) => createHash("sha256").update(v).digest("hex");
const mac = (key: Uint8Array | string, v: string) => createHmac("sha256", key).update(v).digest();

/** AWS Signature V4 for one request — enough for S3, Cloudflare R2, MinIO, DigitalOcean Spaces. */
export function signS3(o: { method: string; url: URL; headers: Record<string, string>; bodyHash: string; region: string; accessKey: string; secretKey: string; now: Date }) {
  const amzDate = o.now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const day = amzDate.slice(0, 8);
  const headers: Record<string, string> = { ...o.headers, host: o.url.host, "x-amz-content-sha256": o.bodyHash, "x-amz-date": amzDate };
  const names = Object.keys(headers).sort();
  const canonical = [o.method, o.url.pathname, o.url.searchParams.toString(), ...names.map((n) => `${n}:${headers[n].trim()}`), "", names.join(";"), o.bodyHash].join("\n");
  const scope = `${day}/${o.region}/s3/aws4_request`;
  const key = mac(mac(mac(mac(`AWS4${o.secretKey}`, day), o.region), "s3"), "aws4_request");
  const signature = createHmac("sha256", key).update(["AWS4-HMAC-SHA256", amzDate, scope, sha(canonical)].join("\n")).digest("hex");
  delete headers.host; // fetch sets it
  return { ...headers, authorization: `AWS4-HMAC-SHA256 Credential=${o.accessKey}/${scope},SignedHeaders=${names.join(";")},Signature=${signature}` };
}

function s3(): Storage {
  const env = (name: string) => {
    const v = process.env[name];
    if (!v) throw new Error(`Kho ảnh S3 chưa cấu hình: thiếu ${name}`);
    return v;
  };
  const call = async (method: string, key: string, body?: Uint8Array, mime?: string) => {
    // path-style address: works with every S3-compatible provider
    const url = new URL(`${env("S3_ENDPOINT").replace(/\/$/, "")}/${env("S3_BUCKET")}/${key.split("/").map(encodeURIComponent).join("/")}`);
    const headers = signS3({
      method,
      url,
      headers: mime ? { "content-type": mime } : {},
      bodyHash: sha(body ?? ""),
      region: process.env.S3_REGION || "auto",
      accessKey: env("S3_ACCESS_KEY_ID"),
      secretKey: env("S3_SECRET_ACCESS_KEY"),
      now: new Date(),
    });
    return fetch(url, { method, headers, body: body as BodyInit | undefined, signal: AbortSignal.timeout(60_000) });
  };
  const fail = (method: string, res: Response) => new Error(`Kho ảnh S3 trả lỗi ${res.status} khi ${method}`);
  return {
    name: "s3",
    async put(key, bytes, mime) {
      const res = await call("PUT", key, bytes, mime);
      if (!res.ok) throw fail("ghi", res);
    },
    async get(key) {
      const res = await call("GET", key);
      if (res.status === 404) return null;
      if (!res.ok) throw fail("đọc", res);
      return new Uint8Array(await res.arrayBuffer());
    },
    async remove(key) {
      const res = await call("DELETE", key);
      if (!res.ok && res.status !== 404) throw fail("xóa", res);
    },
  };
}

/** New uploads go to BLOG_STORAGE (local by default); a stored photo is always read from the adapter it was written to. */
export const storageFor = (name: string = process.env.BLOG_STORAGE || "local"): Storage => (name === "s3" ? s3() : local);
