import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { D, F, imageForm, order, P, setup } from "./helpers/blog-db";

let t: Awaited<ReturnType<typeof setup>>;
before(async () => {
  t = await setup();
});
after(() => t.close());

const u = () => t.users;
const photo = async (user: Parameters<typeof t.api>[0], site: string, color: string) => (await t.api(user, "POST", `sites/${site}/media`, await imageForm(color))).data.id as string;
const make = async (user: Parameters<typeof t.api>[0], site: string, fields: object) => {
  const { data } = await t.api(user, "POST", `sites/${site}/articles`, fields);
  return (await t.api(user, "GET", `articles/${data.id}`)).data;
};
const save = (user: Parameters<typeof t.api>[0], a: { id: string; version: number }, fields: object, mode = "auto") => t.api(user, "PATCH", `articles/${a.id}`, { version: a.version, fields, mode });
const key = async (user: Parameters<typeof t.api>[0], site: string, scopes: string[]) => (await t.api(user, "POST", `sites/${site}/keys`, { name: "k", scopes })).data as { id: string; key: string };

test("1+2: title, excerpt, cover and A→X→B→Y→C survive a save and reload; the cover is not added to the body", async () => {
  const [x, y, c] = [await photo(u().writerA, "site-a", "red"), await photo(u().writerA, "site-a", "green"), await photo(u().writerA, "site-a", "blue")];
  const a = await make(u().writerA, "site-a", {});
  const title = "Đà Nẵng về đêm: những trải nghiệm đáng thử";
  const saved = await save(u().writerA, a, { title, excerpt: "Mô tả ngắn", coverAssetId: c, contentJson: D(P("A"), F(x, "X"), P("B"), F(y, "Y"), P("C")) });
  assert.equal(saved.status, 200);
  const back = (await t.api(u().writerA, "GET", `articles/${a.id}`)).data;
  assert.equal(back.title, title);
  assert.equal(back.excerpt, "Mô tả ngắn");
  assert.equal(back.coverAssetId, c);
  assert.equal(order(back.contentJson), "A X B Y C");
  assert.ok(!JSON.stringify(back.contentJson).includes(c));
  assert.equal(back.slug, "da-nang-ve-dem-nhung-trai-nghiem-dang-thu");
});

test("9: preview, exported HTML and the API keep photo order, captions, table and button", async () => {
  const x = await photo(u().ownerA, "site-a", "orange");
  const a = await make(u().ownerA, "site-a", {
    title: "Bài đủ khối",
    contentJson: D(P("Đoạn một"), F(x, "Chú thích X"), { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [P("Ô bảng")] }] }] }, { type: "callout", attrs: { tone: "warning" }, content: [P("Lưu ý nhé")] }, { type: "cta", attrs: { label: "Đặt ngay", url: "https://a.example/dat" } }, P("Đoạn cuối")),
  });
  assert.equal((await t.api(u().ownerA, "POST", `articles/${a.id}/publish`, { confirm: true })).status, 200);
  const k = await key(u().ownerA, "site-a", ["content:read"]);
  const api = await t.v1(k.key, "GET", `articles/${a.slug}`);
  const preview = await t.api(u().ownerA, "GET", `articles/${a.id}/preview`);
  const file = await t.api(u().ownerA, "GET", `articles/${a.id}/export`);
  const embedded = await t.api(u().ownerA, "GET", `articles/${a.id}/export?embed=1`);
  for (const [name, html, img] of [["api", api.data.article.contentHtml, x], ["preview", preview.data, x], ["export", file.data, x], ["embedded", embedded.data, "data:image/webp;base64"]]) {
    const at = ["Đoạn một", img, "Chú thích X", "Ô bảng", "Lưu ý nhé", "Đặt ngay", "Đoạn cuối"].map((s) => html.lastIndexOf(s));
    assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), `${name}: ${at}`);
  }
  assert.match(preview.headers.get("x-robots-tag")!, /noindex/);
  assert.match(api.data.article.contentHtml, /http:\/\/studio\.test\/blog-media\//);
  assert.ok(file.data.includes(".dbs-article .dbs-callout"));
  const again = await t.v1(k.key, "GET", `articles/${a.slug}`, undefined, { "if-none-match": api.headers.get("etag")! });
  assert.equal(again.status, 304);
});

test("11: customer A cannot read, change, list or borrow anything of customer B by changing ids", async () => {
  const pb = await photo(u().ownerB, "site-b", "purple");
  const b = await make(u().ownerB, "site-b", { title: "Bí mật của B", contentJson: D(P("nháp B"), F(pb, "P")) });
  const revs = (await save(u().ownerB, b, { excerpt: "x" }, "manual")).data;
  const rid = (await t.api(u().ownerB, "GET", `articles/${b.id}/revisions`)).data.items[0].id;
  const mine = await make(u().ownerA, "site-a", { title: "Bài của A" });
  for (const who of [u().ownerA, u().writerA, u().outsider, u().staff]) {
    const calls: [string, string, unknown?][] = [
      ["GET", `articles/${b.id}`], ["PATCH", `articles/${b.id}`, { version: revs.version, fields: { title: "hack" } }], ["DELETE", `articles/${b.id}`], ["GET", `articles/${b.id}/preview`], ["GET", `articles/${b.id}/export`],
      ["GET", `articles/${b.id}/revisions`], ["GET", `articles/${b.id}/revisions/${rid}`], ["POST", `articles/${b.id}/publish`, { confirm: true }], ["POST", `articles/${b.id}/copy`, { siteId: "site-a" }], ["POST", `articles/${b.id}/archive`, {}],
      ["GET", "sites/site-b/articles"], ["POST", "sites/site-b/articles", {}], ["GET", "sites/site-b/media"], ["DELETE", `sites/site-b/media/${pb}`], ["POST", "sites/site-b/ai", { task: "titles" }], ["GET", "sites/site-b/keys"], ["PATCH", "sites/site-b", { name: "x" }], ["GET", "sites/site-b/templates"],
      ["GET", "orgs/org-b/members"], ["POST", "orgs/org-b/members", { username: "abc", role: "owner" }],
    ];
    for (const [method, path, body] of calls) assert.equal((await t.api(who, method, path, body)).status, 404, `${who.id} ${method} ${path}`);
  }
  // through her own site: B's ids mean nothing there
  assert.equal((await t.api(u().ownerA, "DELETE", `sites/site-a/media/${pb}`)).status, 404);
  assert.equal((await t.api(u().ownerA, "GET", `articles/${mine.id}/revisions/${rid}`)).status, 404);
  assert.equal((await save(u().ownerA, mine, { coverAssetId: pb })).status, 422);
  const stolen = await save(u().ownerA, mine, { contentJson: D(P("x"), F(pb, "P")) });
  assert.ok(!JSON.stringify(stolen.data).includes(pb), "B's photo is dropped from A's article");
  assert.equal((await t.api(u().ownerA, "POST", `articles/${mine.id}/copy`, { siteId: "site-b" })).status, 404);
  // keys: bound to one site
  const k = await key(u().ownerA, "site-a", ["content:read", "articles:write", "media:write", "articles:publish"]);
  for (const [m, path] of [["GET", `manage/articles/${b.id}`], ["PATCH", `manage/articles/${b.id}`], ["POST", `manage/articles/${b.id}/publish`]]) assert.equal((await t.v1(k.key, m, path, m === "GET" ? undefined : { version: 1 })).status, 404);
  assert.equal((await t.api(null, "GET", `articles/${b.id}`)).status, 401);
  assert.equal((await t.api(u().ownerB, "GET", `articles/${b.id}`)).data.title, "Bí mật của B");
});

test("roles: a writer drafts and submits but cannot publish, manage, or reach the customer's other website", async () => {
  const a = await make(u().writerA, "site-a", { title: "Bài của người viết", contentJson: D(P("nội dung")) });
  assert.equal((await t.api(u().writerA, "POST", `articles/${a.id}/publish`, { confirm: true })).status, 403);
  assert.equal((await t.api(u().writerA, "GET", "sites/site-a/keys")).status, 403);
  assert.equal((await t.api(u().writerA, "PATCH", "sites/site-a", { name: "x" })).status, 403);
  assert.equal((await t.api(u().writerA, "GET", "sites/site-a2/articles")).status, 404);
  const sent = await t.api(u().writerA, "POST", `articles/${a.id}/submit`, {});
  assert.equal(sent.data.status, "pending");
  const live = await t.api(u().ownerA, "POST", `articles/${a.id}/publish`, {});
  assert.equal(live.data.status, "published");
  // staff with the "content" module work on this app's own website only
  assert.equal((await t.api(u().staff, "GET", "sites/danang-driver-guide/articles")).status, 200);
  assert.equal((await t.api(u().outsider, "GET", "sites/danang-driver-guide/articles")).status, 404);
});

test("12: the public API returns published versions only; a draft edit does not change the live article", async () => {
  const x = await photo(u().ownerA, "site-a2", "cyan");
  const a = await make(u().ownerA, "site-a2", { title: "Bài công khai", contentJson: D(P("bản một"), F(x, "X")) });
  const k = await key(u().ownerA, "site-a2", ["content:read"]);
  const { readAsset } = await import("../src/lib/blog/media");
  assert.equal((await t.v1(k.key, "GET", "articles")).data.total, 0);
  assert.equal((await t.v1(k.key, "GET", `articles/${a.slug}`)).status, 404);
  assert.equal((await readAsset(x))!.isPublic, false);
  const live = (await t.api(u().ownerA, "POST", `articles/${a.id}/publish`, {})).data;
  assert.equal((await readAsset(x))!.isPublic, true);
  const draft = (await save(u().ownerA, live, { title: "Tiêu đề mới", slug: "dia-chi-moi", contentJson: D(P("bản hai")) })).data;
  assert.equal(draft.status, "draft");
  assert.equal(draft.live, true);
  const seen = (await t.v1(k.key, "GET", "articles/bai-cong-khai")).data.article;
  assert.equal(seen.title, "Bài công khai");
  assert.match(seen.contentHtml, /bản một/);
  assert.equal((await t.v1(k.key, "GET", "articles/dia-chi-moi")).status, 404);
  assert.equal((await t.v1(k.key, "GET", `manage/articles/${a.id}`)).status, 403, "a read key never sees drafts");
  // publish again: the old address points to the new one, the unused photo is private again
  await t.api(u().ownerA, "POST", `articles/${a.id}/publish`, {});
  assert.equal((await t.v1(k.key, "GET", "articles/bai-cong-khai")).data.movedTo, "dia-chi-moi");
  assert.equal((await readAsset(x))!.isPublic, false);
  await t.api(u().ownerA, "POST", `articles/${a.id}/unpublish`, {});
  assert.equal((await t.v1(k.key, "GET", "articles/dia-chi-moi")).status, 404);
  assert.equal((await t.v1(k.key, "GET", "articles")).data.total, 0);
  await t.api(u().ownerA, "DELETE", `sites/site-a2/keys/${k.id}`);
  assert.equal((await t.v1(k.key, "GET", "articles")).status, 401, "a revoked key stops working");
});

test("14: a save based on an old version is refused, keeps Vietnamese text, and overwriting keeps the other version in history", async () => {
  const a = await make(u().ownerA, "site-a", { title: "Hai tab", contentJson: D(P("gốc")) });
  const one = await save(u().ownerA, a, { contentJson: D(P("Tab một: phở, bánh mì, cà phê sữa đá")) });
  assert.equal(one.status, 200);
  const two = await save(u().writerA, a, { contentJson: D(P("Tab hai: Huế thương")) });
  assert.equal(two.status, 409);
  assert.equal(two.data.error.version, one.data.version);
  assert.equal(order((await t.api(u().ownerA, "GET", `articles/${a.id}`)).data.contentJson), "Tab một: phở, bánh mì, cà phê sữa đá");
  const forced = await save(u().writerA, { id: a.id, version: two.data.error.version }, { contentJson: D(P("Tab hai: Huế thương")) }, "overwrite");
  assert.equal(order(forced.data.contentJson), "Tab hai: Huế thương");
  const revs = (await t.api(u().ownerA, "GET", `articles/${a.id}/revisions`)).data.items;
  const lost = revs.find((r: { kind: string }) => r.kind === "conflict");
  const restored = await t.api(u().ownerA, "POST", `articles/${a.id}/revisions/${lost.id}/restore`, { version: forced.data.version });
  assert.equal(order(restored.data.contentJson), "Tab một: phở, bánh mì, cà phê sữa đá");
  // at the same instant: exactly one wins
  const v = restored.data.version;
  const both = await Promise.all([1, 2].map((n) => save(u().ownerA, { id: a.id, version: v }, { excerpt: `${n}` })));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
});

test("publishing asks before leaving gaps, and refuses an empty article", async () => {
  const empty = await make(u().ownerA, "site-a", {});
  assert.equal((await t.api(u().ownerA, "POST", `articles/${empty.id}/publish`, { confirm: true })).status, 422);
  const gaps = await make(u().ownerA, "site-a", { title: "Còn thiếu", contentJson: D(P("Giá [cần xác minh: giá vé]"), F(null, "")) });
  const asked = await t.api(u().ownerA, "POST", `articles/${gaps.id}/publish`, {});
  assert.equal(asked.data.error.code, "needs_confirm");
  assert.equal(asked.data.error.warnings.length, 2);
  assert.equal((await t.api(u().ownerA, "POST", `articles/${gaps.id}/publish`, { confirm: true })).status, 200);
});

test("slugs are unique per website, and a copy on another site is independent", async () => {
  const x = await photo(u().ownerA, "site-a", "teal");
  const one = await make(u().ownerA, "site-a", { title: "Trùng tên", contentJson: D(P("gốc"), F(x, "X")), seo: { title: "SEO riêng" } });
  const two = await make(u().ownerA, "site-a", { title: "Trùng tên" });
  assert.deepEqual([one.slug, two.slug], ["trung-ten", "trung-ten-2"]);
  assert.equal((await save(u().ownerA, two, { slug: "trung-ten" })).data.error.code, "slug_taken");
  const { data } = await t.api(u().ownerA, "POST", `articles/${one.id}/copy`, { siteId: "site-a2" });
  const copy = (await t.api(u().ownerA, "GET", `articles/${data.id}`)).data;
  assert.equal(copy.slug, "trung-ten");
  assert.deepEqual(copy.seo, {});
  assert.equal(copy.assets.length, 1);
  assert.notEqual(copy.assets[0].id, x);
  await save(u().ownerA, copy, { contentJson: D(P("đã đổi")) });
  assert.equal(order((await t.api(u().ownerA, "GET", `articles/${one.id}`)).data.contentJson), "gốc X");
});

test("uploads are checked by content, and a photo in use cannot be deleted", async () => {
  const form = new FormData();
  form.set("file", new File(["<svg onload=alert(1)>"], "x.png", { type: "image/png" }));
  assert.equal((await t.api(u().ownerA, "POST", "sites/site-a/media", form)).status, 415);
  const x = await photo(u().ownerA, "site-a", "pink");
  assert.equal(await photo(u().ownerA, "site-a", "pink"), x, "the same file is stored once");
  await make(u().ownerA, "site-a", { title: "Dùng ảnh", contentJson: D(F(x, "X")) });
  assert.equal((await t.api(u().ownerA, "DELETE", `sites/site-a/media/${x}`)).data.error.code, "in_use");
});

test("webhooks: signed, sent once per event, retried with the same id after a failure", async () => {
  const got: { id: string; ok: boolean }[] = [];
  let down = true;
  let secret = "";
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c)).on("end", () => {
      const [, time, v1] = /^t=(\d+),v1=(\w+)$/.exec(String(req.headers["x-danava-signature"]))!;
      got.push({ id: JSON.parse(raw).id, ok: createHmac("sha256", secret).update(`${time}.${raw}`).digest("hex") === v1 });
      res.writeHead(down ? 500 : 200).end();
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  await t.api(u().ownerA, "PATCH", "sites/site-a", { webhookUrl: `http://127.0.0.1:${(server.address() as { port: number }).port}/hook` });
  const { eq } = await import("drizzle-orm");
  secret = (await t.db.select().from(t.schema.sites).where(eq(t.schema.sites.id, "site-a")))[0].webhookSecret!;
  const a = await make(u().ownerA, "site-a", { title: "Có webhook", contentJson: D(P("x")) });
  await t.api(u().ownerA, "POST", `articles/${a.id}/publish`, {});
  const id = t.changes.at(-1)!.delivery!;
  const { deliver } = await import("../src/lib/blog/webhooks");
  await deliver(id, 1);
  assert.equal((await t.api(u().ownerA, "GET", "sites/site-a/deliveries")).data.items[0].status, "failed");
  down = false;
  await t.api(u().ownerA, "POST", `sites/site-a/deliveries/${id}`, {});
  assert.equal((await t.api(u().ownerA, "GET", "sites/site-a/deliveries")).data.items[0].status, "delivered");
  await deliver(id, 1);
  assert.deepEqual(got, [{ id, ok: true }, { id, ok: true }]);
  await t.api(u().ownerA, "PATCH", "sites/site-a", { webhookUrl: null });
  server.close();
});

test("management API: create, upload, edit, submit, publish, take down", async () => {
  const k = await key(u().ownerA, "site-a2", ["content:read", "articles:write", "media:write", "articles:publish"]);
  const img = (await t.v1(k.key, "POST", "manage/media", await imageForm("navy"))).data;
  const a = (await t.v1(k.key, "POST", "manage/articles", { title: "Từ API", category: "Tin", tags: ["biển"], contentJson: D(P("một"), F(img.id, "X"), P("hai")) })).data;
  assert.equal((await t.v1(k.key, "PATCH", `manage/articles/${a.id}`, { excerpt: "thiếu version" })).status, 422);
  const b = (await t.v1(k.key, "PATCH", `manage/articles/${a.id}`, { version: a.version, excerpt: "đã sửa" })).data;
  assert.equal((await t.v1(k.key, "POST", `manage/articles/${a.id}/submit`, {})).data.status, "pending");
  assert.equal((await t.v1(k.key, "POST", `manage/articles/${a.id}/publish`, {})).status, 200);
  assert.ok(b.version > a.version);
  assert.equal((await t.v1(k.key, "GET", `articles?category=${encodeURIComponent("Tin")}&tag=${encodeURIComponent("biển")}&perPage=1`)).data.items[0].title, "Từ API");
  assert.equal((await t.v1(k.key, "GET", "articles?category=khac")).data.total, 0);
  assert.equal((await t.v1(k.key, "POST", `manage/articles/${a.id}/unpublish`, {})).status, 200);
});

test("members: a customer's owner adds people to their own websites only", async () => {
  const bad = await t.api(u().ownerA, "POST", "orgs/org-a/members", { username: "moi", password: "ngan", role: "member" });
  assert.equal(bad.status, 422);
  const ok = await t.api(u().ownerA, "POST", "orgs/org-a/members", { username: "bientap", password: "mat-khau-du-dai-123", role: "member", siteRoles: { "site-a2": "publisher", "site-b": "publisher" } });
  assert.equal(ok.status, 200);
  const roles = await t.db.select().from(t.schema.siteRoles);
  assert.ok(!roles.some((r) => r.siteId === "site-b"), "a role on another customer's site is ignored");
  assert.equal((await t.api(u().ownerA, "POST", "orgs/org-a/members", { username: "owner-b", role: "owner" })).status, 409);
  assert.equal((await t.api(u().ownerA, "POST", "orgs", { name: "Mới" })).status, 403);
});

test("languages: a translation is its own article, made from the original with photos in place; taking down the original takes it down", async () => {
  const x = await photo(u().ownerA, "site-a", "purple");
  const vi = await make(u().ownerA, "site-a", { title: "Bài ba thứ tiếng", contentJson: D(P("Trước"), F(x, "Chú thích"), P("Sau")) });
  const en = (await t.api(u().ownerA, "POST", `articles/${vi.id}/translations`, { locale: "en" })).data;
  assert.notEqual(en.id, vi.id);
  assert.deepEqual([en.locale, en.translationOf, en.slug, en.status], ["en", vi.id, `${vi.slug}-en`, "draft"]);
  assert.equal(order(en.contentJson), order(vi.contentJson));
  assert.equal((await t.api(u().ownerA, "POST", `articles/${en.id}/translations`, { locale: "en" })).data.id, en.id, "asked again: the same one");
  assert.equal((await t.api(u().ownerA, "POST", `articles/${en.id}/translations`, { locale: "vi" })).data.id, vi.id);
  assert.equal((await t.api(u().ownerA, "POST", `articles/${vi.id}/translations`, { locale: "xx" })).status, 422);
  assert.ok((await t.api(u().ownerB, "POST", `articles/${vi.id}/translations`, { locale: "ko" })).status >= 403);

  const saved = (await save(u().ownerA, en, { title: "Three languages", slug: "three-languages", contentJson: D(P("Before"), F(x, "Caption"), P("After")) })).data;
  assert.equal((await t.api(u().ownerA, "POST", `articles/${vi.id}/publish`, { confirm: true })).status, 200);
  assert.equal((await t.api(u().ownerA, "POST", `articles/${en.id}/publish`, { version: saved.version, confirm: true })).status, 200);
  const k = await key(u().ownerA, "site-a", ["content:read"]);
  const slugs = async (q: string) => (await t.v1(k.key, "GET", `articles?perPage=50${q}`)).data.items.map((i: { slug: string }) => i.slug);
  assert.ok((await slugs("")).includes(vi.slug) && !(await slugs("")).includes("three-languages"), "a website asks for its own language unless it names another");
  assert.deepEqual(await slugs("&locale=en"), ["three-languages"]);
  assert.equal((await t.v1(k.key, "GET", "articles/three-languages")).data.article.jsonLd.inLanguage, "en");

  const listed = (await t.api(u().ownerA, "GET", "sites/site-a/articles?perPage=50")).data.items;
  assert.ok(!listed.some((i: { id: string }) => i.id === en.id));
  assert.deepEqual(listed.find((i: { id: string }) => i.id === vi.id).languages.map((l: { locale: string }) => l.locale), ["en"]);

  assert.equal((await t.api(u().ownerA, "POST", `articles/${vi.id}/unpublish`, {})).status, 200);
  assert.deepEqual(await slugs("&locale=en"), []);
});
