/**
 * The sample websites in examples/, started as real processes against the real public API (temporary database, real HTTP, real webhooks).
 * PHP is skipped when no PHP CLI is found (PHP_BIN, `php`, or XAMPP).   UPDATE_EXAMPLES=1 rewrites examples/exported-article.html.
 */
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { D, F, imageForm, P, setup } from "./helpers/blog-db";

const php = [process.env.PHP_BIN, "php", "C:/xampp/php/php.exe"].find((p) => p && spawnSync(p, ["-v"]).status === 0);
const kinds = [
  { name: "Node", site: "site-a", skip: false, command: () => [process.execPath, "examples/node-site/server.mjs"] },
  { name: "PHP", site: "site-a2", skip: !php, command: (port: number) => [php!, "-S", `127.0.0.1:${port}`, "examples/php/index.php"] },
];
const cacheDir = mkdtempSync(join(tmpdir(), "danava-php-"));
const children: ChildProcess[] = [];
let t: Awaited<ReturnType<typeof setup>>;
let api: Server;
let apiUrl = "";
let apiDown = false;
const calls: string[] = [];
const answers: number[] = [];

const listen = (server: Server) => new Promise<number>((r) => server.listen(0, "127.0.0.1", () => r((server.address() as { port: number }).port)));
const freePort = async () => {
  const s = createServer();
  const port = await listen(s);
  await new Promise((r) => s.close(r));
  return port;
};

before(async () => {
  t = await setup();
  const { handleV1 } = await import("../src/lib/blog/public-api");
  api = createServer(async (req, res) => {
    calls.push(req.url!);
    if (apiDown) return res.writeHead(500).end();
    const path = req.url!.replace("/api/v1/", "").split("?")[0].split("/");
    const answer = await handleV1(new Request(apiUrl + req.url, { method: req.method, headers: req.headers as Record<string, string> }), path, apiUrl, { changed() {} });
    answers.push(answer.status);
    res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(Buffer.from(await answer.arrayBuffer()));
  });
  apiUrl = `http://127.0.0.1:${await listen(api)}`;
});
after(async () => {
  await Promise.all(children.map((c) => new Promise((r) => (c.once("exit", r), c.kill()))));
  await new Promise((r) => (api.close(r), api.closeAllConnections()));
  await t.close();
  rmSync(cacheDir, { recursive: true, force: true });
});

for (const kind of kinds) {
  test(`${kind.name}: list, article, SEO, moved address, sitemap, cache, signed webhook`, { skip: kind.skip && "không có PHP CLI" }, async () => {
    const owner = t.users.ownerA;
    const ok = async (method: string, path: string, body?: unknown) => {
      const r = await t.api(owner, method, path, body);
      assert.ok(r.status < 300, `${method} ${path}: ${r.status} ${JSON.stringify(r.data)}`);
      return r.data;
    };
    const port = await freePort();
    const base = `http://127.0.0.1:${port}`;
    await ok("PATCH", `sites/${kind.site}`, { baseUrl: "https://khach.example", articlePath: "/bai-viet/{slug}", webhookUrl: `${base}/webhooks/danava` });
    const { eq } = await import("drizzle-orm");
    const secret = (await t.db.select().from(t.schema.sites).where(eq(t.schema.sites.id, kind.site)))[0].webhookSecret!;
    const { key } = await ok("POST", `sites/${kind.site}/keys`, { name: "web", scopes: ["content:read"] });

    // articles: one full of blocks, one draft
    const photo = (await ok("POST", `sites/${kind.site}/media`, await imageForm("teal"))).id;
    const table = { type: "table", content: [{ type: "tableRow", content: [{ type: "tableHeader", content: [P("Món")] }, { type: "tableHeader", content: [P("Ghi chú")] }] }, { type: "tableRow", content: [{ type: "tableCell", content: [P("Mì Quảng")] }, { type: "tableCell", content: [P("Ô bảng")] }] }] };
    const H = (text: string) => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
    const blocks = (first: string) => D(P(first), F(photo, "Chú thích X"), P("Đoạn B"), H("Ăn gì"), table, { type: "callout", attrs: { tone: "info" }, content: [P("Lưu ý nhỏ")] }, { type: "cta", attrs: { label: "Đặt ngay", url: "https://khach.example/dat" } }, P("Đoạn C"));
    const { id } = await ok("POST", `sites/${kind.site}/articles`, { title: 'Ăn & chơi </script><b>"Đà Nẵng"', slug: "an-choi", excerpt: "Tóm <tắt>", category: "Ẩm thực", contentJson: blocks("Đoạn A") });
    await ok("POST", `articles/${id}/publish`, { confirm: true });
    await ok("POST", `sites/${kind.site}/articles`, { title: "Bản nháp bí mật", slug: "ban-nhap", contentJson: D(P("chưa đăng")) });
    if (process.env.UPDATE_EXAMPLES && kind.name === "Node") {
      const sample = await ok("POST", `sites/${kind.site}/articles`, { title: "Bài mẫu: chèn ảnh đúng vị trí", contentJson: blocks("Đoạn A") });
      writeFileSync("examples/exported-article.html", await ok("GET", `articles/${sample.id}/export?embed=1`));
    }

    const [bin, ...args] = kind.command(port);
    const start = (args: string[], port: number, seconds: string) => children.push(spawn(bin, args, { env: { ...process.env, PORT: String(port), DANAVA_API_URL: apiUrl, DANAVA_API_KEY: key, DANAVA_WEBHOOK_SECRET: secret, DANAVA_CACHE_DIR: join(cacheDir, seconds), DANAVA_CACHE_SECONDS: seconds }, stdio: "ignore" }));
    start(args, port, "600");
    const get = async (path: string) => {
      const r = await fetch(base + path, { redirect: "manual" });
      return { status: r.status, text: await r.text(), location: r.headers.get("location") };
    };
    for (let i = 0; i < 100 && !(await get("/").then((r) => r.status === 200, () => false)); i++) await new Promise((r) => setTimeout(r, 100));

    const home = await get("/");
    assert.equal(home.status, 200);
    assert.ok(home.text.includes('href="/bai-viet/an-choi"') && home.text.includes("Tóm &lt;tắt&gt;"));
    assert.ok(!home.text.includes("bí mật"));
    assert.equal((await get("/bai-viet/ban-nhap")).status, 404);
    assert.equal((await get("/?page=9")).status, 404);
    assert.equal((await get("/bai-viet/..%2Fmanage%2Farticles")).status, 404);

    const page = await get("/bai-viet/an-choi");
    assert.equal(page.status, 200);
    const main = page.text.slice(page.text.indexOf('class="dbs-content"'));
    const at = ["Đoạn A", photo, "Chú thích X", "Đoạn B", "Ăn gì", "Mì Quảng", "Ô bảng", "Lưu ý nhỏ", "Đặt ngay", "Đoạn C"].map((s) => main.indexOf(s));
    assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), String(at));
    assert.match(main, /<figcaption[^>]*>Chú thích X/);
    assert.match(main, /<table[\s\S]*<td[\s\S]*Ô bảng/);
    assert.match(main, /href="https:\/\/khach\.example\/dat"/);
    assert.equal(page.text.match(/<h1/g)!.length, 1);
    assert.ok(page.text.includes('<link rel="canonical" href="https://khach.example/bai-viet/an-choi">'));
    assert.ok(page.text.includes('<meta name="robots" content="index,follow">'));
    assert.ok(page.text.includes('<meta name="description" content="Tóm &lt;tắt&gt;">'));
    assert.ok(page.text.includes(".dbs-article"));
    const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(page.text)![1]);
    assert.equal(ld.headline, 'Ăn & chơi </script><b>"Đà Nẵng"');
    for (const r of [home, page]) assert.ok(!r.text.includes(key) && !r.text.includes(secret), "khóa không xuống trình duyệt");
    const map = (await get("/sitemap.xml")).text;
    assert.ok(map.includes("<loc>https://khach.example/bai-viet/an-choi</loc>") && !map.includes("ban-nhap"));

    // cached: no further API call, and pages stay up while the studio is down
    const n = calls.length;
    await get("/bai-viet/an-choi");
    assert.equal(calls.length, n);

    // a change is not visible until the webhook arrives, and a forged one does nothing
    const { deliver, sign } = await import("../src/lib/blog/webhooks");
    const publish = async (fields: object) => {
      const { version } = await ok("GET", `articles/${id}`);
      await ok("PATCH", `articles/${id}`, { version, fields });
      await ok("POST", `articles/${id}/publish`, { confirm: true });
      return t.changes.at(-1)!.delivery!;
    };
    const first = await publish({ contentJson: blocks("Đoạn A đã sửa") });
    const hook = (signature: string, body: string) => fetch(`${base}/webhooks/danava`, { method: "POST", headers: { "x-danava-signature": signature }, body }).then(async (r) => `${r.status} ${await r.text()}`);
    const now = Math.floor(Date.now() / 1000);
    const forged = JSON.stringify({ id: "gia", event: "article.updated" });
    assert.equal(await hook(sign("sai", forged, now), forged), "401 bad signature");
    assert.equal(await hook(sign(secret, forged, now - 900), forged), "401 bad signature", "quá cũ");
    assert.equal(await hook(sign(secret, forged, now), `${forged} `), "401 bad signature", "nội dung bị đổi");
    assert.equal(await hook("", forged), "401 bad signature");
    assert.ok(!(await get("/bai-viet/an-choi")).text.includes("đã sửa"));
    await deliver(first, 1);
    assert.equal((await ok("GET", `sites/${kind.site}/deliveries`)).items[0].status, "delivered");
    assert.ok((await get("/bai-viet/an-choi")).text.includes("Đoạn A đã sửa"));

    // the same event again (fresh signature): acknowledged, the cache is left alone
    const [row] = await t.db.select().from(t.schema.webhookDeliveries).where(eq(t.schema.webhookDeliveries.id, first));
    const body = JSON.stringify(row.payload);
    const m = calls.length;
    assert.equal(await hook(sign(secret, body, now), body), "200 duplicate");
    await get("/bai-viet/an-choi");
    assert.equal(calls.length, m);
    assert.equal(createHmac("sha256", secret).update(`${now}.${body}`).digest("hex"), sign(secret, body, now).split("v1=")[1], "đúng công thức ghi trong tài liệu");

    // new address: the old one answers 301
    await deliver(await publish({ slug: "dia-chi-moi" }), 1);
    const moved = await get("/bai-viet/an-choi");
    assert.deepEqual([moved.status, moved.location], [301, "/bai-viet/dia-chi-moi"]);
    assert.equal((await get("/bai-viet/dia-chi-moi")).status, 200);

    // the studio is down: cached pages still answer, others say so honestly
    await get("/");
    apiDown = true;
    assert.equal((await get("/bai-viet/dia-chi-moi")).status, 200);
    assert.equal((await get("/bai-viet/chua-tung-mo")).status, 503);
    apiDown = false;

    // an expired copy is checked with its ETag (304), and still used while the studio is down
    const port2 = await freePort();
    start(kind.command(port2).slice(1), port2, "0");
    const get2 = () => fetch(`http://127.0.0.1:${port2}/bai-viet/dia-chi-moi`).then(async (r) => ({ status: r.status, text: await r.text() }));
    for (let i = 0; i < 100 && !(await get2().then((r) => r.status === 200, () => false)); i++) await new Promise((r) => setTimeout(r, 100));
    answers.length = 0;
    const again = await get2();
    assert.deepEqual(answers, [200, 304], "site, rồi bài viết");
    assert.ok(again.text.includes("Đoạn A đã sửa"));
    apiDown = true;
    assert.equal((await get2()).status, 200);
    apiDown = false;

    // taken down: gone
    await ok("POST", `articles/${id}/unpublish`, {});
    await deliver(t.changes.at(-1)!.delivery!, 1);
    assert.equal((await get("/bai-viet/dia-chi-moi")).status, 404);
    assert.ok(!(await get("/")).text.includes("dia-chi-moi"));
  });
}

test("the exported sample keeps the order, is scoped and self-contained", () => {
  const html = readFileSync("examples/exported-article.html", "utf8");
  const body = html.slice(html.indexOf("</style>"));
  const at = ["Đoạn A", "data:image/webp;base64", "Chú thích X", "Đoạn B", "Ô bảng", "Đặt ngay", "Đoạn C"].map((s) => body.lastIndexOf(s));
  assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), String(at));
  assert.ok(!/<script|\son\w+=/i.test(html));
  const css = /<style>([\s\S]*?)<\/style>/.exec(html)![1].replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector] of css.matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)) for (const s of selector.split(",")) assert.match(s.trim(), /^\.dbs-article/, s);
});
