import { and, desc, eq, isNull } from "drizzle-orm";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Card } from "@/components/admin/ui";
import { KeysCard, WebhookCard } from "@/components/blog/admin/settings";
import { StudioShell } from "@/components/blog/admin/shell";
import { db, schema } from "@/db";
import { SCOPES } from "@/lib/blog/access";
import { listDeliveries } from "@/lib/blog/webhooks";

export const metadata: Metadata = { title: "Kết nối website" };

export default function ConnectPage() {
  return (
    <StudioShell perm="manage">
      {async ({ current }) => {
        const { site } = current;
        const c = schema.siteCredentials;
        const [keys, deliveries, h] = await Promise.all([db.select({ id: c.id, name: c.name, prefix: c.prefix, scopes: c.scopes, lastUsedAt: c.lastUsedAt, createdAt: c.createdAt }).from(c).where(and(eq(c.siteId, site.id), isNull(c.revokedAt))).orderBy(desc(c.createdAt)), listDeliveries(current), headers()]);
        const origin = process.env.SITE_URL?.replace(/\/$/, "") || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
        return (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <div className="grid gap-6">
              <KeysCard key={site.id} siteId={site.id} scopes={SCOPES} keys={keys.map((k) => ({ ...k, lastUsedAt: k.lastUsedAt?.toISOString() ?? null, createdAt: k.createdAt.toISOString() }))} />
              <WebhookCard key={`w${site.id}`} siteId={site.id} url={site.webhookUrl} secret={site.webhookSecret} deliveries={deliveries.map((d) => ({ ...d, createdAt: d.createdAt.toISOString() }))} />
            </div>
            <Card title="Website lấy bài như thế nào">
              <div className="grid gap-3 p-5 text-sm">
                {site.isHome && <p className="rounded-xl bg-emerald-50 p-3">Đây là chính website này: bài xuất bản tự hiện ở trang /blog và trang chủ, không cần khóa API.</p>}
                <ol className="list-decimal space-y-2 pl-5">
                  <li>Tạo khóa chỉ có quyền “Đọc bài đã xuất bản”.</li>
                  <li>Người quản lý kỹ thuật của website đặt khóa vào biến môi trường ở máy chủ và gọi API bên dưới.</li>
                  <li>Website in ra HTML kèm CSS mà API trả về, nên bài hiện giống bản xem trước.</li>
                </ol>
                <pre className="overflow-x-auto rounded-xl bg-night p-4 text-[13px] leading-relaxed text-white">{`curl -H "Authorization: Bearer $DANAVA_KEY" \\
  ${origin}/api/v1/articles

curl -H "Authorization: Bearer $DANAVA_KEY" \\
  ${origin}/api/v1/articles/{slug}`}</pre>
                <p>
                  Có mã mẫu chạy được cho Node.js và PHP trong thư mục <code>examples/</code>, và tài liệu đầy đủ trong <code>docs/blog-api.md</code> của mã nguồn. Website khác chỉ hiện bài sau khi được cài đoạn mã này.
                </p>
              </div>
            </Card>
          </div>
        );
      }}
    </StudioShell>
  );
}
