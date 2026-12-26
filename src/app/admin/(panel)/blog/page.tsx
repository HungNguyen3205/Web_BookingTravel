import type { Metadata } from "next";
import Link from "next/link";
import { eq, and, count, notInArray, isNotNull } from "drizzle-orm";
import { Badge, Button, Card, EmptyState, Input } from "@/components/admin/ui";
import { NewArticle } from "@/components/blog/admin/articles";
import { StudioShell } from "@/components/blog/admin/shell";
import "@/components/blog/studio.css";
import { db, schema } from "@/db";
import { formatDateTime } from "@/lib/admin/labels";
import { listArticles } from "@/lib/blog/articles";
import { assetUrl } from "@/lib/blog/media";
import { articleLocales, statusLabels, type ArticleLocale, type ArticleStatus } from "@/lib/blog/types";

export const metadata: Metadata = { title: "Blog Studio" };
const PER_PAGE = 20;
const tones = { draft: "gray", pending: "amber", published: "green", archived: "gray" } as const;

export default function BlogStudio({ searchParams }: PageProps<"/admin/blog">) {
  return (
    <StudioShell>
      {async ({ current }) => {
        const sp = await searchParams;
        const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
        const [status, q, category] = [one("status"), one("q"), one("category")];
        const page = Math.max(1, Number(one("page")) || 1);
        const { site, perms } = current;
        const [list, old] = await Promise.all([listArticles(current, { status, q, category, page, perPage: PER_PAGE, grouped: true }), site.isHome ? oldPosts() : 0]);
        const n = (s: ArticleStatus) => list.counts[s] ?? 0;
        const filters: [string, string, number][] = [
          ["", "Tất cả", n("draft") + n("pending") + n("published")],
          ["draft", "Nháp", n("draft")],
          ["pending", "Chờ duyệt", n("pending")],
          ["published", "Đã xuất bản", n("published")],
          ["archived", "Lưu trữ", n("archived")],
        ];
        const url = (o: Record<string, string>) => {
          const u = new URLSearchParams(Object.entries({ status, q, category, ...o }).filter(([, v]) => v));
          return `/admin/blog${u.size ? `?${u}` : ""}`;
        };
        return (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <nav aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-1">
                {filters.map(([key, label, total]) => (
                  <Link key={key} href={url({ status: key })} aria-current={status === key ? "true" : undefined} className={`rounded-full px-4 py-2 text-sm font-medium ${status === key ? "bg-night text-white" : "bg-white text-ink hover:bg-slate-100"}`}>
                    {label} <span className="opacity-70">{total}</span>
                  </Link>
                ))}
              </nav>
              {perms.has("write") && <NewArticle siteId={site.id} />}
            </div>
            <form action="/admin/blog" className="mb-4 flex flex-wrap gap-2">
              {status && <input type="hidden" name="status" value={status} />}
              <Input name="q" type="search" defaultValue={q} placeholder="Tìm theo tiêu đề" aria-label="Tìm bài" className="!w-72 max-w-full" />
              {site.categories.length > 0 && (
                <select name="category" defaultValue={category} aria-label="Danh mục" className="rounded-xl border border-line bg-white px-3 text-sm">
                  <option value="">Mọi danh mục</option>
                  {site.categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              )}
              <Button variant="secondary">Tìm</Button>
            </form>
            <Card>
              {!list.items.length ? (
                <EmptyState>{q || status || category ? "Không có bài nào khớp bộ lọc." : "Website này chưa có bài viết. Bấm “Viết bài mới” để bắt đầu."}</EmptyState>
              ) : (
                <ul className="divide-y divide-line">
                  {list.items.map((a) => (
                    <li key={a.id} className="group relative flex items-center gap-4 px-4 py-3.5 hover:bg-ivory/60 sm:px-5">
                      <span className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-ivory sm:block">
                        {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail, drafts included (checked by the route) */}
                        {a.coverAssetId && <img src={assetUrl(a.coverAssetId, "sm")} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Link href={`/admin/blog/edit/${a.id}`} prefetch={false} className="font-semibold text-ink underline-offset-2 after:absolute after:inset-0 group-hover:underline">
                          {a.title || "Chưa có tiêu đề"}
                        </Link>
                        <span className="mt-1 block truncate text-sm text-muted">
                          {[a.category, `Sửa ${formatDateTime(a.updatedAt)}`, a.updatedBy].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span className="relative hidden items-center gap-1.5 md:flex">
                        {a.translationOf && <Badge tone="gray">{articleLocales[a.locale as ArticleLocale]}</Badge>}
                        {a.languages.map((l) => (
                          <Link key={l.id} href={`/admin/blog/edit/${l.id}`} prefetch={false} title={`Mở bản ${articleLocales[l.locale as ArticleLocale]} (${l.live ? "đang đăng" : statusLabels[l.status]})`} className={`rounded-full border px-2.5 py-1 text-xs font-semibold uppercase ${l.live ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-line bg-white text-muted"} hover:border-gold`}>
                            {l.locale}
                          </Link>
                        ))}
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        <Badge tone={tones[a.status]}>{statusLabels[a.status]}</Badge>
                        {a.live && a.status !== "published" && <span className="text-xs text-emerald-800">bản cũ đang đăng</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            {list.total > PER_PAGE && (
              <nav aria-label="Trang" className="mt-4 flex items-center justify-center gap-4 text-sm">
                {page > 1 && <Link className="underline" href={url({ page: String(page - 1) })}>← Trang trước</Link>}
                <span>
                  Trang {page} / {Math.ceil(list.total / PER_PAGE)}
                </span>
                {page * PER_PAGE < list.total && <Link className="underline" href={url({ page: String(page + 1) })}>Trang sau →</Link>}
              </nav>
            )}
            {site.isHome && (
              <p className="mt-6 text-sm text-muted">
                Có {old} bài viết kiểu cũ (ba thứ tiếng, Facebook, file JSON), vẫn hiện trên website.{" "}
                <Link href="/admin/blog/old" className="font-medium text-ink underline">
                  Mở danh sách bài kiểu cũ
                </Link>
              </p>
            )}
          </>
        );
      }}
    </StudioShell>
  );
}

/** old posts not yet moved to the studio */
async function oldPosts() {
  const moved = db.select({ id: schema.articles.legacyPostId }).from(schema.articles).where(and(isNotNull(schema.articles.legacyPostId), eq(schema.articles.status, "published")));
  const [row] = await db.select({ n: count() }).from(schema.posts).where(notInArray(schema.posts.id, moved));
  return row.n;
}
