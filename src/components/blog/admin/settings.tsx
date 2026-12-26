"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "@/components/admin/ui";
import { brandCss, FONTS } from "@/lib/blog/brand";
import { heading, para, text, type DocNode } from "@/lib/blog/doc";
import { renderBody } from "@/lib/blog/render";
import type { BrandSettings } from "@/lib/blog/types";
import { call, messageOf, when } from "../client";

type Msg = { ok: boolean; text: string } | null;
const Said = ({ msg }: { msg: Msg }) => (msg ? <Alert tone={msg.ok ? "green" : "red"}>{msg.text}</Alert> : null);
/** run a request, say what happened, refresh the server data */
function useSend() {
  const router = useRouter();
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const send = async <T,>(method: string, path: string, body: unknown, ok: string): Promise<T | null> => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await call<T>(method, path, body);
      setMsg({ ok: true, text: ok });
      router.refresh();
      return r;
    } catch (e) {
      setMsg({ ok: false, text: messageOf(e) });
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { msg, busy, send };
}

/* ---------- Mẫu bài ---------- */
export function DeleteTemplate({ siteId, id, name }: { siteId: string; id: string; name: string }) {
  const { msg, send } = useSend();
  return (
    <>
      <button type="button" className="text-sm text-rose-700 underline" onClick={() => confirm(`Xóa mẫu “${name}”? Các bài đã dùng mẫu không bị ảnh hưởng.`) && void send("DELETE", `sites/${siteId}/templates/${id}`, undefined, "Đã xóa.")}>
        Xóa mẫu
      </button>
      {msg && !msg.ok && <Said msg={msg} />}
    </>
  );
}

/* ---------- Thương hiệu ---------- */
const sample: DocNode = {
  type: "doc",
  content: [
    heading(2, "Tiêu đề phụ của bài viết"),
    { type: "paragraph", content: [text("Đoạn văn mẫu để xem kiểu chữ tiếng Việt: Huế, Đà Nẵng, Hội An. Đây là "), text("một liên kết", [{ type: "link", attrs: { href: "#mau" } }]), text(" trong bài.")] },
    { type: "bulletList", content: ["Ý thứ nhất", "Ý thứ hai"].map((t) => ({ type: "listItem", content: [para(t)] })) },
    { type: "blockquote", content: [para("Một câu trích dẫn.")] },
    { type: "callout", attrs: { tone: "tip" }, content: [para("Hộp mẹo hay.")] },
    { type: "cta", attrs: { label: "Liên hệ ngay", url: "#mau", note: "Cần tư vấn thêm?", align: "center" } },
  ],
};
export function BrandForm({ siteId, brand, site }: { siteId: string; brand: BrandSettings; site: { name: string; baseUrl: string; articlePath: string; categories: string[]; isHome: boolean } }) {
  const [b, setB] = useState(brand);
  const [s, setS] = useState({ ...site, categories: site.categories.join("\n") });
  const { msg, busy, send } = useSend();
  const css = useMemo(() => brandCss(b, ".brand-sample .dbs-article"), [b]);
  const html = useMemo(() => renderBody(sample, { asset: () => null }), []);
  const color = (k: keyof BrandSettings, label: string) => (
    <label className="flex items-center gap-3 text-sm">
      <input type="color" value={String(b[k])} onChange={(e) => setB({ ...b, [k]: e.target.value })} className="h-10 w-14 cursor-pointer rounded-lg border border-line bg-white p-1" />
      {label}
    </label>
  );
  const pick = (k: keyof BrandSettings, label: string, options: [string, string][]) => (
    <Field label={label}>
      <Select value={String(b[k])} onChange={(e) => setB({ ...b, [k]: e.target.value })}>
        {options.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </Select>
    </Field>
  );
  const range = (k: "fontSize" | "radius", label: string, min: number, max: number) => (
    <Field label={`${label}: ${b[k]}px`}>
      <input type="range" min={min} max={max} value={b[k]} onChange={(e) => setB({ ...b, [k]: Number(e.target.value) })} className="accent-gold" />
    </Field>
  );
  const fonts = Object.keys(FONTS).map((f): [string, string] => [f, f]);
  return (
    <form
      className="grid items-start gap-6 xl:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        void send("PATCH", `sites/${siteId}`, { name: s.name, baseUrl: s.baseUrl, ...(site.isHome ? {} : { articlePath: s.articlePath }), categories: s.categories.split("\n"), brand: b }, "Đã lưu. Trình soạn thảo, bản xem trước và website cùng dùng kiểu này.");
      }}
    >
      <div className="grid gap-6">
        <Card title="Kiểu bài viết">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {pick("font", "Phông chữ nội dung", fonts)}
            {pick("headingFont", "Phông tiêu đề", fonts)}
            {range("fontSize", "Cỡ chữ", 14, 22)}
            {range("radius", "Bo góc", 0, 32)}
            {pick("spacing", "Khoảng cách", [["compact", "Gọn"], ["normal", "Vừa"], ["airy", "Thoáng"]])}
            {pick("buttonStyle", "Kiểu nút", [["solid", "Nền màu"], ["outline", "Chỉ viền"], ["pill", "Bo tròn"]])}
            {color("textColor", "Màu chữ")}
            {color("headingColor", "Màu tiêu đề")}
            {color("accentColor", "Màu nhấn")}
            {color("buttonColor", "Màu nút")}
            {color("buttonTextColor", "Màu chữ trên nút")}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={b.toc} onChange={(e) => setB({ ...b, toc: e.target.checked })} className="h-5 w-5 accent-gold" />
              Tự tạo mục lục cho bài dài
            </label>
          </div>
        </Card>
        <Card title="Website">
          <div className="grid gap-4 p-5">
            <Field label="Tên website">
              <Input value={s.name} required maxLength={120} onChange={(e) => setS({ ...s, name: e.target.value })} />
            </Field>
            <Field label="Tên miền" hint="Dùng để tạo địa chỉ bài và canonical">
              <Input value={s.baseUrl} placeholder="https://ten-mien.com" onChange={(e) => setS({ ...s, baseUrl: e.target.value })} />
            </Field>
            {!site.isHome && (
              <Field label="Đường dẫn bài viết" hint="{slug} là phần riêng của từng bài">
                <Input value={s.articlePath} onChange={(e) => setS({ ...s, articlePath: e.target.value })} />
              </Field>
            )}
            <Field label="Danh mục" hint="Mỗi dòng một danh mục">
              <Textarea rows={4} value={s.categories} onChange={(e) => setS({ ...s, categories: e.target.value })} />
            </Field>
            <Field label="Hồ sơ thương hiệu cho AI" hint="Chỉ ghi điều đúng: website là ai, dịch vụ gì, giọng văn. AI chỉ dùng cho website này.">
              <Textarea rows={6} maxLength={6000} value={b.profile} onChange={(e) => setB({ ...b, profile: e.target.value })} />
            </Field>
          </div>
        </Card>
        <Said msg={msg} />
        <div>
          <Button disabled={busy}>{busy ? "Đang lưu…" : "Lưu thay đổi"}</Button>
        </div>
      </div>
      <Card title="Xem thử" className="xl:sticky xl:top-6">
        <style>{css}</style>
        <div className="brand-sample bg-white p-6" dangerouslySetInnerHTML={{ __html: html }} />
      </Card>
    </form>
  );
}

/* ---------- Kết nối ---------- */
type Key = { id: string; name: string; prefix: string; scopes: string[]; lastUsedAt: string | null; createdAt: string };
type Delivery = { id: string; event: string; status: string; attempts: number; lastError: string | null; createdAt: string };
export function KeysCard({ siteId, keys, scopes }: { siteId: string; keys: Key[]; scopes: Record<string, string> }) {
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState(["content:read"]);
  const [fresh, setFresh] = useState("");
  const [copied, setCopied] = useState(false);
  const { msg, busy, send } = useSend();
  return (
    <Card title="Khóa API">
      <div className="grid gap-5 p-5">
        {fresh && (
          <Alert tone="amber">
            <b>Chép khóa này ngay — sau khi đóng trang sẽ không xem lại được:</b>
            <code className="my-2 block break-all rounded-lg bg-white p-3 text-ink">{fresh}</code>
            <button type="button" className="font-semibold underline" onClick={() => navigator.clipboard.writeText(fresh).then(() => setCopied(true))}>
              {copied ? "Đã chép" : "Chép khóa"}
            </button>
            <p className="mt-2">Chỉ đặt khóa ở máy chủ của website (biến môi trường). Không đưa vào JavaScript chạy trên trình duyệt.</p>
          </Alert>
        )}
        {keys.length > 0 && (
          <ul className="divide-y divide-line">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <b>{k.name}</b> <code className="text-sm text-muted">{k.prefix}…</code>
                  <span className="block text-sm text-muted">
                    {k.scopes.map((s) => scopes[s] ?? s).join(" · ")} · {k.lastUsedAt ? `dùng lần cuối ${when(k.lastUsedAt)}` : "chưa dùng"}
                  </span>
                </span>
                <Button type="button" variant="danger" onClick={() => confirm(`Thu hồi khóa “${k.name}”? Website đang dùng khóa này sẽ không lấy được bài nữa.`) && void send("DELETE", `sites/${siteId}/keys/${k.id}`, undefined, "Đã thu hồi khóa.")}>
                  Thu hồi
                </Button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await send<{ key: string }>("POST", `sites/${siteId}/keys`, { name, scopes: chosen }, "Đã tạo khóa.");
            if (r) {
              setFresh(r.key);
              setCopied(false);
              setName("");
            }
          }}
        >
          <Field label="Tên khóa mới">
            <Input value={name} required maxLength={80} placeholder="Ví dụ: Máy chủ website" onChange={(e) => setName(e.target.value)} />
          </Field>
          <fieldset className="grid gap-1.5 text-sm">
            <legend className="mb-1 font-medium">Khóa được làm gì</legend>
            {Object.entries(scopes).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-gold" checked={chosen.includes(k)} onChange={(e) => setChosen(e.target.checked ? [...chosen, k] : chosen.filter((x) => x !== k))} />
                {label}
              </label>
            ))}
          </fieldset>
          <div>
            <Button disabled={busy || !chosen.length}>Tạo khóa</Button>
          </div>
          <Said msg={msg} />
        </form>
      </div>
    </Card>
  );
}
const states: Record<string, string> = { pending: "đang gửi", delivered: "đã nhận", failed: "chưa gửi được" };
export function WebhookCard({ siteId, url, secret, deliveries }: { siteId: string; url: string | null; secret: string | null; deliveries: Delivery[] }) {
  const [value, setValue] = useState(url ?? "");
  const [show, setShow] = useState(false);
  const { msg, busy, send } = useSend();
  return (
    <Card title="Báo cho website khi có bài mới (webhook)">
      <div className="grid gap-4 p-5">
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send("PATCH", `sites/${siteId}`, { webhookUrl: value.trim() || null }, value.trim() ? "Đã lưu địa chỉ nhận." : "Đã tắt webhook.");
          }}
        >
          <Field label="Địa chỉ nhận" hint="Website xóa bộ nhớ đệm khi nhận tin, nên bài mới hiện ngay. Để trống = tắt.">
            <Input type="url" value={value} placeholder="https://ten-mien.com/danava-webhook" onChange={(e) => setValue(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy}>Lưu</Button>
            {url && (
              <Button type="button" variant="secondary" disabled={busy} onClick={() => void send("POST", `sites/${siteId}/deliveries`, {}, "Đã gửi thử — xem kết quả ở danh sách bên dưới.")}>
                Gửi thử
              </Button>
            )}
          </div>
        </form>
        {secret && (
          <p className="text-sm">
            Mã ký (đặt ở máy chủ nhận):{" "}
            {show ? (
              <code className="break-all">{secret}</code>
            ) : (
              <button type="button" className="font-semibold underline" onClick={() => setShow(true)}>
                Hiện mã
              </button>
            )}
          </p>
        )}
        <Said msg={msg} />
        {deliveries.length > 0 && (
          <ul className="divide-y divide-line text-sm">
            {deliveries.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <code>{d.event}</code> · {when(d.createdAt)} · <b className={d.status === "failed" ? "text-rose-700" : ""}>{states[d.status] ?? d.status}</b>
                  {d.lastError && d.status !== "delivered" && <span className="block text-rose-700">{d.lastError}</span>}
                </span>
                {d.status !== "delivered" && (
                  <button type="button" className="font-semibold underline" onClick={() => void send("POST", `sites/${siteId}/deliveries/${d.id}`, {}, "Đã gửi lại.")}>
                    Gửi lại
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

/* ---------- Khách hàng & thành viên ---------- */
type Member = { userId: string; username: string; fullName: string | null; active: boolean; role: "owner" | "member"; siteRoles: Record<string, string> };
export type OrgView = { id: string; name: string; sites: { id: string; name: string; baseUrl: string }[]; members: Member[] };

function MemberForm({ org, member, onDone }: { org: OrgView; member?: Member; onDone: () => void }) {
  const [role, setRole] = useState<string>(member?.role ?? "member");
  const { msg, busy, send } = useSend();
  return (
    <form
      className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        const siteRoles = Object.fromEntries(org.sites.map((s) => [s.id, f[`site:${s.id}`] ?? ""]));
        const r = await send("POST", `orgs/${org.id}/members`, { username: member?.username ?? f.username, fullName: f.fullName, password: f.password, role, siteRoles }, "Đã lưu thành viên.");
        if (r) onDone();
      }}
    >
      {!member && (
        <>
          <Field label="Tên đăng nhập">
            <Input name="username" required autoComplete="off" />
          </Field>
          <Field label="Họ tên">
            <Input name="fullName" />
          </Field>
          <Field label="Mật khẩu" hint="Tối thiểu 12 ký tự. Để trống nếu tài khoản đã có sẵn.">
            <Input name="password" type="password" autoComplete="new-password" />
          </Field>
        </>
      )}
      <Field label="Vai trò với khách hàng này">
        <Select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="member">Thành viên (theo từng website)</option>
          <option value="owner">Quản trị khách hàng (toàn quyền mọi website)</option>
        </Select>
      </Field>
      {role === "member" &&
        org.sites.map((s) => (
          <Field key={s.id} label={s.name}>
            <Select name={`site:${s.id}`} defaultValue={member?.siteRoles[s.id] ?? ""}>
              <option value="">Không được vào</option>
              <option value="writer">Người viết</option>
              <option value="publisher">Người duyệt & xuất bản</option>
            </Select>
          </Field>
        ))}
      <div className="flex items-end gap-2 sm:col-span-2">
        <Button disabled={busy}>Lưu</Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Hủy
        </Button>
      </div>
      <div className="sm:col-span-2">
        <Said msg={msg} />
      </div>
    </form>
  );
}

export function OrgCard({ org }: { org: OrgView }) {
  const [open, setOpen] = useState<string | null>(null);
  const { msg, busy, send } = useSend();
  const close = () => setOpen(null);
  return (
    <Card title={org.name}>
      <div className="grid gap-6 p-5">
        <section>
          <h3 className="mb-2 font-semibold">Website</h3>
          <ul className="grid gap-1 text-sm">
            {org.sites.map((s) => (
              <li key={s.id}>
                <b>{s.name}</b> <span className="text-muted">{s.baseUrl || "chưa có tên miền"}</span>
              </li>
            ))}
            {!org.sites.length && <li className="text-muted">Chưa có website.</li>}
          </ul>
          <form
            className="mt-3 flex flex-wrap items-end gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              if (await send("POST", `orgs/${org.id}/sites`, Object.fromEntries(new FormData(form)), "Đã thêm website.")) form.reset();
            }}
          >
            <Input name="name" required placeholder="Tên website mới" aria-label="Tên website mới" className="!w-56" />
            <Input name="baseUrl" placeholder="https://ten-mien.com" aria-label="Tên miền" className="!w-60" />
            <Button variant="secondary" disabled={busy}>
              Thêm website
            </Button>
          </form>
        </section>
        <section>
          <h3 className="mb-2 font-semibold">Thành viên</h3>
          <ul className="grid gap-2">
            {org.members.map((m) =>
              open === m.userId ? (
                <li key={m.userId}>
                  <p className="mb-1 font-medium">{m.fullName || m.username}</p>
                  <MemberForm org={org} member={m} onDone={close} />
                </li>
              ) : (
                <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 text-sm">
                  <span>
                    <b>{m.fullName || m.username}</b> <span className="text-muted">{m.username}</span>
                    <span className="block text-muted">
                      {m.role === "owner"
                        ? "Quản trị khách hàng"
                        : org.sites
                            .filter((s) => m.siteRoles[s.id])
                            .map((s) => `${s.name}: ${m.siteRoles[s.id] === "publisher" ? "duyệt & xuất bản" : "viết"}`)
                            .join(" · ") || "Chưa được giao website"}
                    </span>
                  </span>
                  <span className="flex gap-3">
                    <button type="button" className="font-semibold underline" onClick={() => setOpen(m.userId)}>
                      Đổi quyền
                    </button>
                    <button type="button" className="text-rose-700 underline" onClick={() => confirm(`Gỡ ${m.username} khỏi ${org.name}?`) && void send("DELETE", `orgs/${org.id}/members/${m.userId}`, undefined, "Đã gỡ thành viên.")}>
                      Gỡ
                    </button>
                  </span>
                </li>
              ),
            )}
          </ul>
          <div className="mt-3">{open === "new" ? <MemberForm org={org} onDone={close} /> : <Button type="button" variant="secondary" onClick={() => setOpen("new")}>+ Thêm thành viên</Button>}</div>
        </section>
        <Said msg={msg} />
      </div>
    </Card>
  );
}
export function NewOrg() {
  const { msg, busy, send } = useSend();
  return (
    <form
      className="mb-6 grid gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (await send("POST", "orgs", Object.fromEntries(new FormData(form)), "Đã thêm khách hàng. Tiếp theo: thêm website và thành viên.")) form.reset();
      }}
    >
      <div className="flex flex-wrap gap-2">
        <Input name="name" required maxLength={120} placeholder="Tên khách hàng mới" aria-label="Tên khách hàng mới" className="!w-72" />
        <Button disabled={busy}>Thêm khách hàng</Button>
      </div>
      <Said msg={msg} />
    </form>
  );
}
