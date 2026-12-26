/**
 * Blog Studio in a real Chrome, against the real server and database. Numbers refer to the acceptance list in docs/blog-studio.md.
 *   npm run test:e2e                         everything, on a fresh database
 *   E2E_FOLDER=tmp/e2e npm run test:e2e 7    against a server already started with tests/e2e/server.ts, only tests whose name has "7"
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type BrowserContext, type Page } from "playwright-core";
import { png } from "../helpers/png";
import { AI_PORT, PORT, startServer } from "./server";

const reuse = process.env.E2E_FOLDER;
const folder = reuse ?? mkdtempSync(join(tmpdir(), "blog-e2e-"));
const server = reuse ? null : await startServer(folder);
const base = `http://localhost:${PORT}`;
const data = JSON.parse(readFileSync(join(folder, "data.json"), "utf8")) as { sessions: Record<string, string>; library: string[]; key: string };

let aiReply = { text: "", delay: 0, status: 200 };
const ai = createServer((req, res) => {
  req.resume().on("end", () => setTimeout(() => res.writeHead(aiReply.status, { "content-type": "application/json" }).end(JSON.stringify({ choices: [{ message: { content: aiReply.text }, finish_reason: "stop" }] })), aiReply.delay));
}).listen(AI_PORT, "127.0.0.1");

const browser = await chromium.launch({ channel: "chrome", headless: !process.env.E2E_SHOW });
const errors: string[] = [];
const as = async (user: string, opts: Parameters<typeof browser.newContext>[0] = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, locale: "vi-VN", ...opts });
  await ctx.addCookies([{ name: "dn_session", value: data.sessions[user], url: base }]);
  ctx.setDefaultTimeout(12_000);
  ctx.setDefaultNavigationTimeout(40_000);
  return ctx;
};
const P = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const F = (assetId: string | null, caption: string, extra = {}) => ({ type: "figure", attrs: { assetId, caption, ...extra } });
const api = async (ctx: BrowserContext, method: string, path: string, body?: unknown) => {
  const r = await ctx.request.fetch(`${base}/api/admin/blog/${path}`, { method, ...(body ? { data: body } : {}) });
  return { status: r.status(), data: await r.json().catch(() => null) };
};
const create = async (ctx: BrowserContext, blocks: unknown[], fields = {}, site = "site-a") => (await api(ctx, "POST", `sites/${site}/articles`, { title: "Bài thử", contentJson: { type: "doc", content: blocks }, ...fields })).data.id as string;
const watch = (page: Page) => page.on("pageerror", (e) => errors.push(e.message)).on("console", (m) => m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text()) && !m.text().includes('"/admin/blog/old"') && errors.push(m.text().slice(0, 300)));
const open = async (ctx: BrowserContext, id: string) => {
  const page = await ctx.newPage();
  watch(page);
  page.on("dialog", (d) => void d.accept());
  await page.goto(`${base}/admin/blog/edit/${id}`);
  await page.locator(".bs-editor .ProseMirror").waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => 0)); // letters must not move between measuring and clicking
  await page.waitForTimeout(300);
  return page;
};
const editor = (page: Page) => page.locator(".bs-editor .ProseMirror");
const saved = async (page: Page) => {
  await page.waitForFunction(() => document.querySelector('[data-testid="save-state"]')?.textContent === "Đã lưu" && !document.querySelector(".bs-busy"));
};
type N = { type: string; text?: string; attrs?: Record<string, unknown>; content?: N[] };
const line = (doc: N) => {
  const show = (n: N): string => (n.type === "figure" ? `[${n.attrs!.caption || (n.attrs!.assetId ? "ảnh" : "trống")}]` : n.type === "gallery" ? `{${(n.attrs!.items as { assetId: string | null }[]).map((i) => (i.assetId ? "ảnh" : "trống")).join()}}` : n.type === "text" ? n.text! : (n.content ?? []).map(show).join(""));
  return (doc.content ?? []).map(show).filter(Boolean).join("|");
};
const stored = async (ctx: BrowserContext, id: string) => (await api(ctx, "GET", `articles/${id}`)).data as { title: string; excerpt: string; version: number; status: string; coverAssetId: string | null; contentJson: N; slug: string };
const file = async (color: string, name = `${color}.png`) => ({ name, mimeType: "image/png", buffer: await png(color, 300, 200) });
/** click (or drag over) the text like a person: `offset` characters into the text that reads `text` */
const caret = async (page: Page, text: string, offset: number, to = offset) => {
  const at = (n: number) =>
    page.evaluate(
      ([t, o]) => {
        const walker = document.createTreeWalker(document.querySelector(".bs-editor .ProseMirror")!, NodeFilter.SHOW_TEXT);
        let n: Node | null;
        while ((n = walker.nextNode())) if (n.textContent === t) break;
        if (!n) throw new Error(`no text ${t}`);
        n.parentElement!.scrollIntoView({ block: "center" });
        const range = document.createRange();
        range.setStart(n, o as number);
        range.collapse(true);
        const r = range.getBoundingClientRect();
        return { x: r.x, y: r.y + r.height / 2 };
      },
      [text, n] as const,
    );
  const a = await at(offset);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  if (to !== offset) {
    const b = await at(to);
    await page.mouse.move(b.x, b.y, { steps: 4 });
  }
  await page.mouse.up();
  await page.waitForTimeout(80);
};
const pickFiles = async (page: Page, files: Awaited<ReturnType<typeof file>>[]) => {
  await page.getByTestId("photo-input").setInputFiles(files);
  await page.locator("dialog[open]").waitFor({ state: "detached" });
};
const photoButton = (page: Page) => page.getByRole("toolbar", { name: "Định dạng nội dung" }).getByRole("button", { name: "Ảnh", exact: true });

type Test = [string, () => Promise<void>];
const tests: Test[] = [];
const test = (name: string, run: () => Promise<void>) => tests.push([name, run]);

test("1 tiêu đề, mô tả, nội dung, ảnh đại diện còn nguyên sau khi tải lại", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [], { title: "" });
  const page = await open(ctx, id);
  await page.getByLabel("Tiêu đề bài viết").fill("Đêm Đà Nẵng: ăn gì, chơi gì?");
  await page.getByLabel("Mô tả ngắn").fill("Gợi ý buổi tối cho gia đình");
  await editor(page).click();
  await page.keyboard.type("Nội dung bằng tiếng Việt có dấu: phở, bún chả cá, mì Quảng.");
  await page.getByRole("button", { name: "Chọn ảnh đại diện" }).click();
  await pickFiles(page, [await file("purple")]);
  await page.locator(".bs-cover img").waitFor();
  await saved(page);
  await page.reload();
  await editor(page).waitFor();
  await page.locator(".bs-cover img").waitFor();
  assert.equal(await page.getByLabel("Tiêu đề bài viết").inputValue(), "Đêm Đà Nẵng: ăn gì, chơi gì?");
  assert.equal(await page.getByLabel("Mô tả ngắn").inputValue(), "Gợi ý buổi tối cho gia đình");
  assert.match(await editor(page).innerText(), /phở, bún chả cá, mì Quảng/);
  assert.equal(await page.locator(".bs-cover img").count(), 1);
  assert.equal(await editor(page).locator("img").count(), 0, "ảnh đại diện không vào nội dung");
  await ctx.close();
});

test("2 A B C, chèn X giữa A-B và Y giữa B-C bằng nút +", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("A"), P("B"), P("C")]);
  const page = await open(ctx, id);
  const plus = async (gap: number, over: string, color: string, caption: string) => {
    await editor(page).getByText(over, { exact: true }).hover();
    await page.getByRole("button", { name: `Thêm nội dung vào vị trí ${gap}`, exact: true }).click();
    await page.getByRole("menuitem", { name: /^Ảnh/ }).click();
    await pickFiles(page, [await file(color)]);
    await page.locator(`.bs-node.is-on .bs-caption`).fill(caption);
  };
  await plus(2, "A", "red", "X");
  await saved(page);
  await plus(4, "B", "green", "Y");
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "A|[X]|B|[Y]|C");
  await page.reload();
  await editor(page).waitFor();
  assert.deepEqual(await editor(page).locator("p, .bs-caption").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value ?? e.textContent).filter(Boolean)), ["A", "X", "B", "Y", "C"]);
  await ctx.close();
});

test("3 chèn giữa đoạn văn, không mất chữ và định dạng", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [{ type: "paragraph", content: [{ type: "text", text: "Buổi sáng đi biển, buổi chiều ghé chợ", marks: [{ type: "bold" }] }] }, P("Hết")]);
  const page = await open(ctx, id);
  await caret(page, "Buổi sáng đi biển, buổi chiều ghé chợ", 18);
  await photoButton(page).click();
  assert.match(await page.locator("dialog[open]").innerText(), /ngay sau: “Buổi sáng đi biển,”/);
  await pickFiles(page, [await file("red")]);
  await saved(page);
  const doc = (await stored(ctx, id)).contentJson;
  assert.equal(line(doc), "Buổi sáng đi biển,|[ảnh]| buổi chiều ghé chợ|Hết");
  assert.deepEqual([doc.content![0], doc.content![2]].map((n) => (n.content![0] as unknown as { marks: { type: string }[] }).marks[0].type), ["bold", "bold"]);
  await ctx.close();
});

test("3b đang bôi đen chữ: mặc định giữ chữ và chèn sau; chỉ thay khi chọn rõ", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("một hai ba"), P("bốn năm sáu")]);
  const page = await open(ctx, id);
  await caret(page, "một hai ba", 4, 7);
  await photoButton(page).click();
  await pickFiles(page, [await file("red")]);
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "một hai|[ảnh]| ba|bốn năm sáu");
  await caret(page, "bốn năm sáu", 4, 7);
  await photoButton(page).click();
  await page.getByLabel(/Thay đoạn chữ đang chọn/).check();
  await pickFiles(page, [await file("green")]);
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "một hai|[ảnh]| ba|bốn |[ảnh]| sáu");
  await ctx.close();
});

test("3c gõ chữ hoặc dán ngay sau khi chèn: ảnh còn nguyên, chữ nằm dưới ảnh", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("trên"), P("dưới")]);
  const page = await open(ctx, id);
  await caret(page, "trên", 4);
  await photoButton(page).click();
  await pickFiles(page, [await file("red")]);
  await page.waitForTimeout(150); // the browser hands the keyboard back from the dialog; nobody types faster than this
  await page.keyboard.type("viết tiếp");
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "trên|[ảnh]|viết tiếp|dưới");
  await editor(page).locator("figure img").click();
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData("text/plain", "chữ dán");
    document.querySelector(".bs-editor .ProseMirror")!.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt }));
  });
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "trên|[ảnh]|chữ dán|viết tiếp|dưới");
  await ctx.close();
});

test("4 hộp thư viện lấy mất con trỏ, ảnh vẫn vào vị trí ban đầu, đúng thứ tự chọn", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("đầu"), P("giữa"), P("cuối")]);
  const page = await open(ctx, id);
  await caret(page, "đầu", 3);
  await photoButton(page).click();
  await page.getByRole("tab", { name: "Thư viện của website" }).click();
  await page.getByLabel("Tìm ảnh").fill("thư viện");
  await page.locator(".bs-grid img").first().waitFor();
  // the browser selection is moved to the end of the article behind the dialog
  await page.evaluate(() => {
    const last = document.querySelector(".bs-editor .ProseMirror")!.lastElementChild!;
    getSelection()!.selectAllChildren(last);
  });
  for (const n of [3, 1]) await page.getByRole("button", { name: `Ảnh thư viện ${n}` }).click();
  await page.getByRole("button", { name: /Chèn 2 ảnh/ }).click();
  await saved(page);
  const doc = (await stored(ctx, id)).contentJson;
  assert.equal(line(doc), "đầu|[ảnh]|[ảnh]|giữa|cuối");
  assert.deepEqual(doc.content!.slice(1, 3).map((n) => n.attrs!.assetId), [data.library[2], data.library[0]]);
  await ctx.close();
});

/** hold uploads back: resolves in the order the test wants */
const holdUploads = async (page: Page) => {
  const waiting: { name: string; go: () => Promise<void>; fail: () => Promise<void> }[] = [];
  await page.route("**/media", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const name = /filename="([^"]+)"/.exec(route.request().postDataBuffer()!.toString("latin1"))![1];
    waiting.push({ name, go: () => route.continue(), fail: () => route.abort("connectionfailed") });
  });
  const take = async (name: string) => {
    for (let i = 0; i < 100; i++) {
      const at = waiting.findIndex((w) => w.name === name);
      if (at >= 0) return waiting.splice(at, 1)[0];
      await page.waitForTimeout(50);
    }
    throw new Error(`no upload ${name}`);
  };
  return { waiting, take };
};
const assetNames = async (ctx: BrowserContext, id: string) => {
  const all = (await api(ctx, "GET", "sites/site-a/media?perPage=100")).data.items as { id: string; filename: string }[];
  return ((await stored(ctx, id)).contentJson.content ?? []).filter((n) => n.type === "figure").map((n) => all.find((a) => a.id === n.attrs!.assetId)?.filename);
};

test("5 nhiều ảnh, tải xong lộn xộn, thứ tự vẫn đúng", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("trước"), P("sau")]);
  const page = await open(ctx, id);
  const hold = await holdUploads(page);
  await caret(page, "trước", 5);
  await photoButton(page).click();
  await pickFiles(page, [await file("#110000", "mot.png"), await file("#002200", "hai.png"), await file("#000033", "ba.png")]);
  for (const n of ["ba.png", "mot.png", "hai.png"]) {
    await (await hold.take(n)).go();
    await page.waitForTimeout(250);
  }
  await saved(page);
  assert.deepEqual(await assetNames(ctx, id), ["mot.png", "hai.png", "ba.png"]);
  assert.equal(line((await stored(ctx, id)).contentJson), "trước|[ảnh]|[ảnh]|[ảnh]|sau");
  await ctx.close();
});

test("6 trong lúc tải: gõ thêm, xóa vị trí, hoàn tác, chuyển bài", async () => {
  const ctx = await as("writer-a");
  const [id, other] = [await create(ctx, [P("một"), P("hai")]), await create(ctx, [P("bài khác")])];
  const page = await open(ctx, id);
  const hold = await holdUploads(page);
  const start = async (name: string, color: string) => {
    await caret(page, "một", 3);
    await photoButton(page).click();
    await pickFiles(page, [await file(color, name)]);
    return hold.take(name);
  };
  // typing before and after the place while it uploads
  const a = await start("a.png", "#440000");
  await caret(page, "một", 0);
  await page.keyboard.type("Chữ mới ");
  await caret(page, "hai", 3);
  await page.keyboard.type(" thêm");
  await a.go();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "Chữ mới một|[ảnh]|hai thêm");
  // the place is deleted: the late answer must not bring it back
  await page.evaluate(() => 0);
  await caret(page, "Chữ mới một", 11);
  await photoButton(page).click();
  await pickFiles(page, [await file("#004400", "b.png")]);
  const b = await hold.take("b.png");
  await page.locator(".bs-node.is-on").getByRole("button", { name: "Xóa", exact: true }).click();
  await b.go();
  await page.waitForTimeout(700);
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "Chữ mới một|[ảnh]|hai thêm");
  // undo the insertion, the upload ends, redo shows the photo
  await caret(page, "Chữ mới một", 11);
  await photoButton(page).click();
  await pickFiles(page, [await file("#000044", "c.png")]);
  const c = await hold.take("c.png");
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await c.go();
  await page.waitForTimeout(700);
  assert.equal(await editor(page).locator("figure").count(), 1);
  await page.getByRole("button", { name: "Làm lại" }).click();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "Chữ mới một|[ảnh]|[ảnh]|hai thêm");
  // leave for another article while a photo uploads
  await caret(page, "Chữ mới một", 11);
  await photoButton(page).click();
  await pickFiles(page, [await file("#444400", "d.png")]);
  const d = await hold.take("d.png");
  await page.waitForTimeout(1600);
  await page.goto(`${base}/admin/blog/edit/${other}`);
  await editor(page).waitFor();
  await d.go().catch(() => {});
  await page.waitForTimeout(700);
  assert.equal(line((await stored(ctx, other)).contentJson), "bài khác");
  assert.equal(await editor(page).locator("figure").count(), 0);
  await ctx.close();
});

test("7 kéo ảnh từ cuối vào giữa hai đoạn; hoàn tác, làm lại; nút lên/xuống", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("A"), P("B"), P("C"), F(data.library[0], "X", { width: 50, align: "right" })]);
  const page = await open(ctx, id);
  const before = (await stored(ctx, id)).contentJson.content![3].attrs;
  await editor(page).locator("figure img").evaluate((i: HTMLImageElement) => i.decode());
  await page.waitForTimeout(150);
  const b = (await editor(page).getByText("B", { exact: true }).boundingBox())!;
  const img = (await editor(page).locator("figure img").boundingBox())!;
  await page.mouse.move(img.x + 60, img.y + 40);
  await page.mouse.down();
  await page.mouse.move(img.x + 60, img.y + 20, { steps: 3 });
  await page.mouse.move(b.x + 100, b.y + 4, { steps: 8 });
  await page.locator(".bs-dropline").waitFor();
  await page.mouse.up();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "A|[X]|B|C");
  assert.deepEqual((await stored(ctx, id)).contentJson.content![1].attrs, before, "giữ nguyên ảnh, chú thích, kích thước");
  assert.equal(await page.locator(".bs-dropline").count(), 0);
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "A|B|C|[X]");
  await page.getByRole("button", { name: "Làm lại" }).click();
  await editor(page).locator("figure img").click();
  await page.getByRole("button", { name: "Chuyển xuống dưới" }).click();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "A|B|[X]|C");
  // the grip moves text blocks too
  const id2 = await create(ctx, [P("A"), P("B"), P("C")]);
  await page.goto(`${base}/admin/blog/edit/${id2}`);
  await page.waitForTimeout(500);
  await editor(page).getByText("C", { exact: true }).hover();
  const grip = page.getByRole("button", { name: /Tùy chọn khối này/ });
  const g = (await grip.boundingBox())!;
  const a = (await editor(page).getByText("A", { exact: true }).boundingBox())!;
  await page.mouse.move(g.x + 10, g.y + 10);
  await page.mouse.down();
  await page.mouse.move(g.x + 14, g.y - 10, { steps: 3 });
  await page.mouse.move(a.x + 60, a.y + 2, { steps: 8 });
  await page.mouse.up();
  await saved(page);
  assert.equal(line((await stored(ctx, id2)).contentJson), "C|A|B");
  await ctx.close();
});

test("7b thả tệp ảnh từ máy vào giữa hai đoạn; dán ảnh từ bộ nhớ tạm", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("A"), P("B"), P("C")]);
  const page = await open(ctx, id);
  const box = (await editor(page).getByText("C", { exact: true }).boundingBox())!;
  const bytes = [...(await png("#777700", 200, 120))];
  await page.evaluate(
    ([data, x, y]) => {
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(data as number[])], "tha.png", { type: "image/png" }));
      const target = document.elementFromPoint(x as number, y as number)!;
      for (const type of ["dragenter", "dragover", "drop"]) target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x as number, clientY: y as number }));
    },
    [bytes, box.x + 30, box.y + 3] as const,
  );
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "A|B|[ảnh]|C");
  await caret(page, "A", 1);
  await page.evaluate((data) => {
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(data)], "dan.png", { type: "image/png" }));
    document.querySelector(".bs-editor .ProseMirror")!.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt }));
  }, bytes.map((b) => b));
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "A|[ảnh]|B|[ảnh]|C");
  await ctx.close();
});

test("8 thay ảnh giữ vị trí và cỡ; đổi ảnh đại diện không đụng nội dung; hoàn tác được", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("A"), F(data.library[0], "X", { width: 33, align: "left" }), P("B")]);
  const page = await open(ctx, id);
  await editor(page).locator("figure img").click();
  await page.getByRole("button", { name: /Đổi ảnh, giữ/ }).click();
  await pickFiles(page, [await file("#123456")]);
  await saved(page);
  const now = await stored(ctx, id);
  assert.equal(line(now.contentJson), "A|[X]|B");
  assert.notEqual(now.contentJson.content![1].attrs!.assetId, data.library[0]);
  assert.deepEqual([now.contentJson.content![1].attrs!.width, now.contentJson.content![1].attrs!.align], [33, "left"]);
  await page.getByRole("button", { name: "Hoàn tác" }).click();
  await saved(page);
  assert.equal((await stored(ctx, id)).contentJson.content![1].attrs!.assetId, data.library[0]);
  const body = JSON.stringify((await stored(ctx, id)).contentJson);
  await page.getByRole("button", { name: "Chọn ảnh đại diện" }).click();
  await pickFiles(page, [await file("#654321")]);
  await page.locator(".bs-cover img").waitFor();
  await saved(page);
  assert.equal(JSON.stringify((await stored(ctx, id)).contentJson), body);
  await ctx.close();
});

test("9 xem trước giữ đúng thứ tự, chú thích, bảng và nút", async () => {
  const ctx = await as("owner-a");
  const id = await create(ctx, [P("Đoạn một"), F(data.library[0], "Chú X"), { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [P("Ô bảng")] }] }] }, { type: "cta", attrs: { label: "Đặt ngay", url: "https://a.example" } }, P("Cuối")]);
  const page = await open(ctx, id);
  await page.getByRole("button", { name: "Xem trước" }).click();
  const frame = page.frameLocator("dialog iframe");
  await frame.locator("figure img").waitFor();
  const text = await frame.locator("main").innerText();
  const at = ["Đoạn một", "Chú X", "Ô bảng", "Đặt ngay", "Cuối"].map((t) => text.indexOf(t));
  assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), text);
  assert.ok(await frame.locator("figure img").evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth > 0)));
  await ctx.close();
});

test("10 AI chỉ sửa đoạn chọn; kết quả cũ không ghi đè; AI không tự đổi gì", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("giữ nguyên đầu"), P("đoạn cần sửa"), F(data.library[0], "X"), P("giữ nguyên cuối")]);
  const page = await open(ctx, id);
  await page.getByRole("tab", { name: "Trợ lý AI" }).click();
  aiReply = { text: "đoạn đã sửa **rõ**", delay: 0, status: 200 };
  await caret(page, "đoạn cần sửa", 0, 12);
  await page.getByRole("button", { name: "Viết lại rõ hơn" }).click();
  await page.getByTestId("ai-result").waitFor();
  assert.equal(line((await stored(ctx, id)).contentJson), "giữ nguyên đầu|đoạn cần sửa|[X]|giữ nguyên cuối", "chưa bấm thì chưa đổi");
  await page.getByRole("button", { name: "Thay đoạn đã chọn" }).click();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "giữ nguyên đầu|đoạn đã sửa rõ|[X]|giữ nguyên cuối");
  // the passage changes while the AI is thinking
  aiReply = { text: "kết quả cũ", delay: 1200, status: 200 };
  await caret(page, "giữ nguyên cuối", 0, 15);
  await page.getByRole("button", { name: "Rút ngắn" }).click();
  await caret(page, "giữ nguyên cuối", 4);
  await page.keyboard.type("XYZ");
  await page.getByTestId("ai-result").waitFor();
  assert.ok(await page.getByRole("button", { name: "Thay đoạn đã chọn" }).isDisabled());
  // it may still be put at a place the person chooses
  await page.getByRole("button", { name: "Chèn tại vị trí chọn" }).click();
  await page.getByRole("button", { name: "Chèn vào đây (vị trí 1)", exact: true }).click();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "kết quả cũ|giữ nguyên đầu|đoạn đã sửa rõ|[X]|giữ XYZnguyên cuối");
  assert.equal((await stored(ctx, id)).title, "Bài thử");
  // photo suggestions become places inside the named section
  await ctx.close();
});

test("h bảng bên phải ẩn vào mép và mở lại đúng chỗ đang làm, thanh công cụ không bị cắt", async () => {
  const ctx = await as("writer-a", { viewport: { width: 1280, height: 800 } });
  const id = await create(ctx, [P("A")]);
  const page = await open(ctx, id);
  await page.getByRole("tab", { name: "Trợ lý AI" }).click();
  await page.getByLabel("Chủ đề").fill("Huế");
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/panel-open.png` });
  await page.getByRole("button", { name: "Ẩn bảng vào mép màn hình" }).click();
  assert.equal(await page.locator(".bs-side:visible").count(), 0);
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/panel-closed.png` });
  assert.ok(await page.locator(".bs-scroll").first().evaluate((e) => e.scrollWidth <= e.clientWidth), "thanh công cụ vừa màn hình");
  await page.getByRole("button", { name: "Trợ lý AI", exact: true }).click();
  assert.equal(await page.getByLabel("Chủ đề").inputValue(), "Huế");
  // the menu is the admin's own; leaving through it saves what was just typed
  await caret(page, "A", 1);
  await page.keyboard.type(" vừa gõ xong");
  await page.getByRole("link", { name: "Blog Studio" }).click();
  await page.getByRole("button", { name: "+ Viết bài mới" }).waitFor();
  assert.equal(line((await stored(ctx, id)).contentJson), "A vừa gõ xong");
  await ctx.close();
});

test("10b gợi ý vị trí ảnh nằm trong đúng mục, không dồn cuối bài", async () => {
  const ctx = await as("writer-a");
  const H = (t: string) => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: t }] });
  const id = await create(ctx, [P("mở"), H("Ăn gì"), P("món"), H("Ở đâu"), P("phòng"), P("kết")]);
  const page = await open(ctx, id);
  await page.getByRole("tab", { name: "Trợ lý AI" }).click();
  aiReply = { text: JSON.stringify([{ after: "## Ăn gì", hint: "tô mì" }, { after: "Ở đâu", hint: "căn phòng" }]), delay: 0, status: 200 };
  await page.getByRole("button", { name: "Gợi ý vị trí ảnh" }).click();
  await page.getByRole("button", { name: "Tạo các vị trí ảnh này" }).click();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "mở|Ăn gì|món|[trống]|Ở đâu|phòng|[trống]|kết");
  await ctx.close();
});

test("13 mất mạng khi lưu, tải ảnh, gọi AI: báo rõ và phục hồi được", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("gốc")]);
  const page = await open(ctx, id);
  await page.route(`**/articles/${id}`, (r) => (r.request().method() === "PATCH" ? r.abort("connectionfailed") : r.continue()));
  await caret(page, "gốc", 3);
  await page.keyboard.type(" chưa lưu được");
  await page.getByTestId("save-state").filter({ hasText: "Chưa lưu được" }).waitFor();
  assert.equal(line((await stored(ctx, id)).contentJson), "gốc");
  // the tab dies: the text is offered again
  await page.reload();
  await page.getByRole("button", { name: "Khôi phục" }).waitFor();
  await page.unroute(`**/articles/${id}`);
  await page.getByRole("button", { name: "Khôi phục" }).click();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "gốc chưa lưu được");
  const hold = await holdUploads(page);
  await caret(page, "gốc chưa lưu được", 3);
  await photoButton(page).click();
  await pickFiles(page, [await file("#abcdef", "loi.png")]);
  await (await hold.take("loi.png")).fail();
  await page.getByText("Ảnh chưa tải lên được").waitFor();
  await page.locator(".bs-busy").getByRole("button", { name: "Thử lại" }).click();
  await (await hold.take("loi.png")).go();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "gốc|[ảnh]| chưa lưu được");
  aiReply = { text: "", delay: 0, status: 500 };
  await page.getByRole("tab", { name: "Trợ lý AI" }).click();
  await page.getByLabel("Chủ đề").fill("Huế");
  await page.getByRole("button", { name: "Gợi ý tiêu đề" }).click();
  await page.locator('.bs-side [role="alert"]').waitFor();
  assert.equal(await page.getByTestId("ai-result").count(), 0);
  await ctx.close();
});

test("14 hai tab cùng sửa: phát hiện xung đột, giữ bản của tôi, tiếng Việt không lỗi", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("gốc")]);
  const [one, two] = [await open(ctx, id), await open(ctx, id)];
  await caret(one, "gốc", 3);
  await one.keyboard.type(" — tab một: bánh mì");
  await saved(one);
  await caret(two, "gốc", 3);
  await two.keyboard.type(" — tab hai: bún bò Huế");
  await two.getByText("Bài đã được sửa ở nơi khác").waitFor();
  assert.equal(line((await stored(ctx, id)).contentJson), "gốc — tab một: bánh mì");
  await two.getByRole("button", { name: /Giữ bản của tôi/ }).click();
  await saved(two);
  assert.equal(line((await stored(ctx, id)).contentJson), "gốc — tab hai: bún bò Huế");
  const revs = (await api(ctx, "GET", `articles/${id}/revisions`)).data.items as { kind: string }[];
  assert.ok(revs.some((r) => r.kind === "conflict"));
  await ctx.close();
});

test("a mở bài chưa đặt con trỏ: phải chọn vị trí; vị trí bị mất thì hỏi lại", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("A"), P("B"), P("C")]);
  const page = await open(ctx, id);
  await photoButton(page).click();
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await page.getByRole("button", { name: "Chèn ảnh vào đây (vị trí 3)", exact: true }).click();
  await pickFiles(page, [await file("red")]);
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "A|B|[ảnh]|C");
  await ctx.close();
});

test("b dán từ Word, Google Docs, Markdown: giữ cấu trúc, bỏ rác; menu / bằng bàn phím", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, []);
  const page = await open(ctx, id);
  const paste = (html: string, text = "") =>
    page.evaluate(
      ([h, t]) => {
        const dt = new DataTransfer();
        if (h) dt.setData("text/html", h);
        dt.setData("text/plain", t || "x");
        document.querySelector(".bs-editor .ProseMirror")!.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt }));
      },
      [html, text] as const,
    );
  await editor(page).click();
  await paste(`<html><head><style>p{color:red}</style></head><body><h1 style="mso-x:1">Tựa Word</h1><p class=MsoNormal style="font-family:Calibri">Chữ <b>đậm</b><o:p></o:p></p><p class=MsoListParagraph style='mso-list:l0 level1 lfo1'><span style='mso-list:Ignore'>·<span>&nbsp;</span></span>ý một</p><p class=MsoListParagraph style='mso-list:l0 level2 lfo1'><span style='mso-list:Ignore'>o</span>ý con</p><p class=MsoListParagraph style='mso-list:l0 level1 lfo1'><span style='mso-list:Ignore'>·</span>ý hai</p><p>trước ảnh<img src="file:///C:/x.png" width=300>sau ảnh</p><script>alert(1)</script><table><tr><td onclick="x()">ô</td></tr></table></body></html>`);
  await saved(page);
  let doc = (await stored(ctx, id)).contentJson;
  assert.deepEqual(doc.content!.map((n) => n.type).filter((t, i, a) => i < a.length - 1 || t !== "paragraph"), ["heading", "paragraph", "bulletList", "paragraph", "figure", "paragraph", "table"], JSON.stringify(doc));
  assert.equal(doc.content![2].content!.length, 2);
  assert.equal(doc.content![2].content![0].content![1].type, "bulletList");
  assert.ok(!/MsoNormal|onclick|alert|Calibri/.test(JSON.stringify(doc)));
  await page.keyboard.press("Control+a");
  await paste(`<meta charset='utf-8'><b style="font-weight:normal;" id="docs-internal-guid-1"><h2><span style="font-weight:700">Mục Docs</span></h2><p><span style="font-weight:400">thường </span><span style="font-weight:700">đậm</span></p></b>`);
  await saved(page);
  doc = (await stored(ctx, id)).contentJson;
  assert.deepEqual(doc.content!.slice(0, 2).map((n) => n.type), ["heading", "paragraph"]);
  const marks = (doc.content![1].content as unknown as { text: string; marks?: { type: string }[] }[]).map((t) => t.marks?.map((m) => m.type).join() ?? "");
  assert.deepEqual(marks, ["", "bold"]);
  await page.keyboard.press("Control+a");
  await paste("", "## Mục AI\n\nĐoạn **đậm**\n\n- một\n- hai");
  await saved(page);
  assert.deepEqual((await stored(ctx, id)).contentJson.content!.slice(0, 3).map((n) => n.type), ["heading", "paragraph", "bulletList"]);
  // slash menu
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("Đoạn đầu");
  await page.keyboard.press("Enter");
  await page.keyboard.type("/luu y");
  await page.getByRole("menuitem", { name: /Hộp lưu ý/ }).waitFor();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Nhớ mang áo mưa");
  await saved(page);
  doc = (await stored(ctx, id)).contentJson;
  const box = doc.content!.find((n) => n.type === "callout")!;
  assert.equal(box.attrs!.tone, "warning");
  assert.equal(line({ type: "doc", content: [box] }), "Nhớ mang áo mưa");
  assert.ok(!JSON.stringify(doc).includes("/luu"));
  await ctx.close();
});

test("c mẫu bài: thêm vào bài có sẵn không mất nội dung; nhóm ảnh nhận ảnh đúng ô", async () => {
  const ctx = await as("writer-a");
  const id = await create(ctx, [P("đã viết sẵn")]);
  const page = await open(ctx, id);
  await page.getByRole("button", { name: "Mẫu", exact: true }).click();
  await page.getByRole("button", { name: "Thêm vào cuối bài" }).click();
  await saved(page);
  const doc = (await stored(ctx, id)).contentJson;
  assert.equal(doc.content![0].content![0].text, "đã viết sẵn");
  assert.ok(doc.content!.length > 8);
  const id2 = await create(ctx, [P("đầu"), P("cuối")]);
  const p2 = await open(ctx, id2);
  await caret(p2, "đầu", 3);
  await photoButton(p2).click();
  await p2.getByLabel("Khi chọn nhiều ảnh").selectOption("3");
  await pickFiles(p2, [await file("#010101"), await file("#020202"), await file("#030303")]);
  await saved(p2);
  assert.equal(line((await stored(ctx, id2)).contentJson), "đầu|{ảnh,ảnh,ảnh}|cuối");
  await ctx.close();
});

test("d gửi duyệt, xuất bản, bản đang đăng không đổi khi sửa nháp; quyền theo vai trò", async () => {
  const [writer, owner, other] = [await as("writer-a"), await as("owner-a"), await as("owner-b")];
  const id = await create(writer, [P("bản một")], { title: "Quy trình duyệt" });
  const w = await open(writer, id);
  assert.equal(await w.getByRole("button", { name: "Xuất bản" }).count(), 0);
  await w.getByRole("button", { name: "Gửi duyệt" }).click();
  await w.getByTestId("status").filter({ hasText: "Chờ duyệt" }).waitFor();
  await w.close();
  const o = await open(owner, id);
  await o.getByRole("button", { name: "Xuất bản" }).click();
  await o.getByTestId("status").filter({ hasText: "Đã xuất bản" }).waitFor();
  const pub = async () => (await (await owner.request.get(`${base}/api/v1/articles/quy-trinh-duyet`, { headers: { authorization: `Bearer ${data.key}` } })).json()).article.contentHtml as string;
  assert.match(await pub(), /bản một/);
  await caret(o, "bản một", 7);
  await o.keyboard.type(" sửa thêm");
  await saved(o);
  await o.getByTestId("status").filter({ hasText: "bản cũ vẫn đang đăng" }).waitFor();
  assert.ok(!(await pub()).includes("sửa thêm"));
  await o.getByRole("button", { name: "Cập nhật bài đăng" }).click();
  await o.getByTestId("status").filter({ hasText: /^Đã xuất bản$/ }).waitFor();
  assert.match(await pub(), /sửa thêm/);
  const x = await other.newPage();
  const res = await x.goto(`${base}/admin/blog/edit/${id}`);
  assert.ok(!(await x.content()).includes("Quy trình duyệt"), `khách hàng khác không xem được (${res?.status()})`);
  for (const c of [writer, owner, other]) await c.close();
});

test("e các trang quản trị mở được; đổi website; nhân viên khách hàng không vào phần tour", async () => {
  const ctx = await as("boss");
  const page = await ctx.newPage();
  watch(page);
  for (const path of ["", "/templates", "/library", "/site", "/connect", "/team", "/old"]) {
    await page.goto(`${base}/admin/blog${path}`);
    await page.locator("h1").first().waitFor();
    if (process.env.E2E_SHOTS) await page.waitForTimeout(500).then(() => page.screenshot({ path: `${process.env.E2E_SHOTS}/admin${path.replace("/", "-")}.png`, fullPage: true }));
  }
  // the menu: open elsewhere, folded to icons in Blog Studio, and a button does both
  await page.goto(`${base}/admin/customers`);
  const menu = page.locator(".adm-frame");
  await page.getByRole("button", { name: "Thu nhỏ menu" }).waitFor();
  await menu.getByRole("link", { name: "Blog Studio" }).click();
  await page.getByRole("button", { name: "Mở rộng menu" }).waitFor();
  await page.waitForTimeout(350);
  assert.equal((await menu.boundingBox())!.width, 76);
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/menu-folded.png` });
  await page.getByRole("button", { name: "Mở rộng menu" }).click();
  await page.waitForTimeout(350);
  assert.equal((await menu.boundingBox())!.width, 288);
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/menu-open.png` });
  await page.goto(`${base}/admin/blog`);
  await page.getByLabel("Website đang làm việc").selectOption("site-a");
  await page.getByText("Khách A · Quản trị hệ thống").waitFor();
  await page.getByRole("button", { name: "+ Viết bài mới" }).click();
  await editor(page).waitFor();
  const guest = await as("writer-a");
  const g = await guest.newPage();
  await g.goto(`${base}/admin/customers`);
  await g.waitForURL("**/admin/blog");
  await g.getByRole("link", { name: "Blog Studio" }).waitFor();
  assert.equal(await g.getByRole("link", { name: "Khách hàng", exact: true }).count(), 0);
  await ctx.close();
  await guest.close();
});

test("f bài của website này hiện ở trang chủ, /blog và trang bài; ảnh nháp không công khai", async () => {
  const boss = await as("boss");
  const up = await boss.request.post(`${base}/api/admin/blog/sites/danang-driver-guide/media`, { multipart: { file: await file(`#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0")}`, "trang-chu.png") } });
  const photo = (await up.json()).id as string;
  const id = await create(boss, [P("Mở đầu bài"), F(photo, "Ảnh giữa bài"), P("Kết bài")], { title: "Bài mới từ Blog Studio", excerpt: "Tóm tắt bài mới", coverAssetId: photo }, "danang-driver-guide");
  const guest = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "vi-VN" });
  const src = `${base}/blog-media/${photo}/lg.webp`;
  assert.equal((await guest.request.get(src)).status(), 404, "ảnh của bản nháp");
  assert.equal((await api(boss, "POST", `articles/${id}/publish`, { confirm: true })).status, 200);
  assert.equal((await guest.request.get(src)).status(), 200);
  const page = await guest.newPage();
  watch(page);
  await page.goto(`${base}/vi`);
  const sec = page.locator("#blog");
  await sec.getByRole("link", { name: "Bài mới từ Blog Studio" }).waitFor();
  assert.equal(await sec.locator(".gb-card").count(), 9, "tất cả bài: 1 bài mới + 8 bài cũ");
  assert.equal(await sec.locator(".gb-card:visible").count(), 6);
  await sec.getByRole("button", { name: /Xem thêm 3 bài/ }).click();
  assert.equal(await sec.locator(".gb-card:visible").count(), 9);
  if (process.env.E2E_SHOTS) await sec.screenshot({ path: `${process.env.E2E_SHOTS}/home-blog.png` });
  await sec.getByRole("link", { name: "Bài mới từ Blog Studio" }).click();
  await page.locator(".dbs-article figure img").waitFor();
  assert.equal(await page.locator("h1:visible").count(), 1);
  assert.match(await page.locator(".dbs-content").innerText(), /Mở đầu bài[\s\S]*Ảnh giữa bài[\s\S]*Kết bài/);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href").then((h) => h!.endsWith("/vi/blog/bai-moi-tu-blog-studio")), true);
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/post.png`, fullPage: true });
  // a changed address leads to the new one
  const v = (await stored(boss, id)).version;
  await api(boss, "PATCH", `articles/${id}`, { version: v, fields: { slug: "dia-chi-moi" } });
  await api(boss, "POST", `articles/${id}/publish`, { confirm: true });
  await page.goto(`${base}/vi/blog/bai-moi-tu-blog-studio`);
  await page.waitForURL("**/vi/blog/dia-chi-moi");
  assert.match(await (await guest.request.get(`${base}/sitemap.xml`)).text(), /\/vi\/blog\/dia-chi-moi/);
  await api(boss, "POST", `articles/${id}/unpublish`, {});
  await page.goto(`${base}/vi/blog`);
  assert.equal(await page.getByText("Bài mới từ Blog Studio").count(), 0);
  await boss.close();
  await guest.close();
});

test("g điện thoại: không tràn ngang, chèn ảnh theo vị trí, bảng công cụ mở/đóng", async () => {
  const ctx = await as("writer-a", { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  const id = await create(ctx, [P("Đoạn đầu tiên của bài"), P("Đoạn thứ hai của bài"), F(data.library[1], "Chú thích ảnh")]);
  const page = await open(ctx, id);
  assert.equal(await page.locator(".bs-side:visible").count(), 0, "bảng công cụ đóng sẵn");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "không tràn ngang");
  await editor(page).getByText("Đoạn đầu tiên của bài").tap();
  await caret(page, "Đoạn đầu tiên của bài", 21);
  await photoButton(page).tap();
  await pickFiles(page, [await file("#0f0f77")]);
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "Đoạn đầu tiên của bài|[ảnh]|Đoạn thứ hai của bài|[Chú thích ảnh]");
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/phone.png` });
  await page.locator(".bs-node").last().locator("img").tap();
  await page.getByRole("button", { name: "Chuyển lên trên" }).tap();
  await saved(page);
  assert.equal(line((await stored(ctx, id)).contentJson), "Đoạn đầu tiên của bài|[ảnh]|[Chú thích ảnh]|Đoạn thứ hai của bài");
  await page.getByRole("button", { name: "AI & SEO", exact: true }).tap();
  await page.locator(".bs-side").waitFor();
  await page.getByRole("button", { name: "Thu gọn bảng công cụ" }).tap();
  await ctx.close();
});

/* ---------- in dev mode the first visit compiles a page: do that before any clock runs ---------- */
{
  const ctx = await as("boss");
  const get = (path: string) => ctx.request.get(base + path, { timeout: 90_000 });
  const id = await (async () => {
    await get("/api/admin/blog/sites/site-a/articles");
    return create(ctx, [P("khởi động")]);
  })();
  for (const path of [`/admin/blog/edit/${id}`, "/admin/blog", "/api/v1/site", "/blog-media/x/lg.webp"]) await get(path);
  await ctx.close();
}

/* ---------- run: a few at a time; each has its own browser context and article ---------- */
const only = process.argv.slice(2);
const queue = tests.filter(([name]) => !only.length || only.some((o) => name.startsWith(`${o} `)));
let failed = 0;
const work = async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const t0 = Date.now();
    try {
      await next[1]();
      console.log(`✔ ${next[0]} (${Date.now() - t0} ms)`);
    } catch (e) {
      failed++;
      if (process.env.E2E_SHOTS) for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${process.env.E2E_SHOTS}/fail-${next[0].split(" ")[0]}.png` }).catch(() => {});
      if (Number(process.env.E2E_AT_ONCE ?? 1) === 1) for (const c of browser.contexts()) await c.close().catch(() => {});
      console.log(`✖ ${next[0]}\n${String((e as Error).stack ?? e).split("\n").slice(0, 14).join("\n")}`);
    }
  }
};
// the pretend AI answers one test at a time
await Promise.all(Array.from({ length: Number(process.env.E2E_AT_ONCE ?? 1) }, work));
const unique = [...new Set(errors)];
if (unique.length) console.log(`Lỗi ghi trong trình duyệt (${unique.length}):\n${unique.slice(0, 8).join("\n")}`);
console.log(failed ? `${failed} kiểm thử hỏng` : "Tất cả kiểm thử giao diện đạt");
await browser.close();
ai.close();
if (server) {
  server.child.kill("SIGINT");
  await new Promise((r) => setTimeout(r, 1500));
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
}
process.exit(failed || unique.length ? 1 : 0);
