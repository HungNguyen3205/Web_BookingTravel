import { asc, eq, max } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert, Badge, HeroButton, TravelHero } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { formatDateTime } from "@/lib/admin/labels";
import { requirePage } from "@/lib/auth/dal";
import { roleLabels } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Nhân viên" };

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const me = await requirePage("users");
  const sp = await searchParams;
  const rows = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      fullName: schema.users.fullName,
      role: schema.users.role,
      active: schema.users.active,
      lastSeen: max(schema.sessions.createdAt),
    })
    .from(schema.users)
    .leftJoin(schema.sessions, eq(schema.sessions.userId, schema.users.id))
    .groupBy(schema.users.id)
    .orderBy(asc(schema.users.username));

  return (
    <>
      <TravelHero
        image="places/hue.jpg"
        eyebrow="Đội ngũ"
        title="Nhân viên tour"
        description={`${rows.length} tài khoản. Mỗi người đăng nhập bằng tài khoản riêng và chỉ thấy đúng phần việc của mình.`}
        actions={<HeroButton href="/admin/users/new">+ Thêm nhân viên</HeroButton>}
      />
      {sp.saved && (
        <div className="mb-6">
          <Alert tone="green">Đã lưu tài khoản.</Alert>
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((u, i) => (
          <Link
            key={u.id}
            href={`/admin/users/${u.id}`}
            className="adm-ticket adm-rise flex items-center gap-4 px-6 py-5"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full text-xl font-semibold ${u.active ? "bg-night text-gold-light" : "bg-slate-200 text-slate-500"}`}>
              {(u.fullName || u.username).slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-ink">
                {u.fullName || u.username}
                {u.id === me.id && <span className="ml-2 text-xs font-normal text-muted">(bạn)</span>}
              </b>
              <small className="block truncate text-muted">@{u.username}</small>
              <span className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="gold">{roleLabels[u.role]}</Badge>
                {!u.active && <Badge tone="red">Đã khóa</Badge>}
              </span>
              <small className="mt-2 block text-xs text-muted">{u.lastSeen ? `Đăng nhập ${formatDateTime(u.lastSeen)}` : "Chưa đăng nhập"}</small>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
