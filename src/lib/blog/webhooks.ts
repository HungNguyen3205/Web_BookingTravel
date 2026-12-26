import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { BlogError, need, notFound, type Access } from "./access";

/**
 * Tells a connected website that an article changed, so it can refresh its cache. The row is written in the same
 * transaction as the change, then sent; a failed one stays listed and can be sent again with the same event id.
 * Signature: X-Danava-Signature: t=<unix>,v1=hex(hmac_sha256(secret, `${t}.${body}`))
 */
export type EventName = "article.published" | "article.updated" | "article.unpublished" | "webhook.test";

export const isPrivateIp = (ip: string) =>
  /^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(22[4-9]|2[3-5]\d)\./.test(ip.replace(/^::ffff:/i, "")) || /^(::1?$|f[cd]|fe[89ab])/i.test(ip);

/** Only public https addresses: the studio must not be usable to reach machines inside our network. */
export async function checkWebhookUrl(raw: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new BlogError(422, "bad_url", "Địa chỉ webhook không hợp lệ.");
  }
  if (process.env.BLOG_WEBHOOK_ALLOW_LOCAL === "true") return url.toString();
  if (url.protocol !== "https:" || url.username || url.password) throw new BlogError(422, "bad_url", "Webhook cần địa chỉ https:// công khai.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const ips = isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (!ips.length || ips.some(isPrivateIp)) throw new BlogError(422, "bad_url", "Webhook phải trỏ tới một máy chủ công khai.");
  return url.toString();
}

export const sign = (secret: string, body: string, t: number) => `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;

type Tx = Pick<typeof db, "insert">;
export async function queueEvent(tx: Tx, site: Access["site"], event: EventName, data: Record<string, unknown>) {
  if (!site.webhookUrl || !site.webhookSecret) return null;
  const id = crypto.randomUUID();
  await tx.insert(schema.webhookDeliveries).values({ id, siteId: site.id, event, payload: { id, event, siteId: site.id, createdAt: new Date().toISOString(), data } });
  return id;
}

export async function deliver(id: string, attempts = 3) {
  const d = schema.webhookDeliveries;
  const [row] = await db.select({ d, url: schema.sites.webhookUrl, secret: schema.sites.webhookSecret }).from(d).innerJoin(schema.sites, eq(schema.sites.id, d.siteId)).where(eq(d.id, id));
  if (!row?.url || !row.secret || row.d.status === "delivered") return;
  const body = JSON.stringify(row.d.payload);
  let error = "";
  for (let i = 1; i <= attempts; i++) {
    try {
      const url = await checkWebhookUrl(row.url);
      const t = Math.floor(Date.now() / 1000);
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-danava-event": row.d.event, "x-danava-delivery": id, "x-danava-signature": sign(row.secret, body, t) },
        body,
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        await db.update(d).set({ status: "delivered", attempts: row.d.attempts + i, lastError: null, deliveredAt: new Date() }).where(eq(d.id, id));
        return;
      }
      error = `HTTP ${res.status}`;
    } catch (e) {
      error = e instanceof BlogError ? e.message : "Không kết nối được tới website nhận";
    }
    if (i < attempts) await new Promise((r) => setTimeout(r, 500 * 4 ** (i - 1)));
  }
  await db.update(d).set({ status: "failed", attempts: row.d.attempts + attempts, lastError: error }).where(eq(d.id, id));
}

export async function listDeliveries(access: Access) {
  need(access, "manage");
  const d = schema.webhookDeliveries;
  return db.select({ id: d.id, event: d.event, status: d.status, attempts: d.attempts, lastError: d.lastError, createdAt: d.createdAt }).from(d).where(eq(d.siteId, access.site.id)).orderBy(desc(d.createdAt)).limit(20);
}
export async function retryDelivery(access: Access, id: string) {
  need(access, "manage");
  const d = schema.webhookDeliveries;
  const [row] = await db.select({ id: d.id }).from(d).where(and(eq(d.id, id), eq(d.siteId, access.site.id)));
  if (!row) throw notFound();
  await deliver(id, 1);
}
