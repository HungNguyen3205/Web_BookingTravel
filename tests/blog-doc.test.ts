import assert from "node:assert/strict";
import { test } from "node:test";
import { brandCss, cleanBrand } from "../src/lib/blog/brand";
import { cleanDoc, headings, plainText, safeUrl, type DocNode } from "../src/lib/blog/doc";
import { docToMarkdown, markdownToBlocks } from "../src/lib/blog/markdown";
import { renderBody } from "../src/lib/blog/render";
import { signS3 } from "../src/lib/blog/storage";
import { builtinTemplates } from "../src/lib/blog/templates";
import { isPrivateIp } from "../src/lib/blog/webhooks";

const asset = (id: string) => ({ src: `/i/${id}.webp`, width: 800, height: 600 });
const doc = (...content: unknown[]) => cleanDoc({ type: "doc", content });
const p = (text: string, marks?: unknown[]) => ({ type: "paragraph", content: [{ type: "text", text, marks }] });

test("dangerous links, unknown nodes and raw HTML never reach the page", () => {
  for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "java\nscript:alert(1)", "data:text/html,x", "vbscript:x", "//evil.example", "/\\evil.example", "https://a.b/\"onmouseover=x"]) assert.equal(safeUrl(bad), null, bad);
  for (const good of ["https://a.vn/x?y=1#z", "/vi/tours", "mailto:a@b.vn", "tel:+84905", "#muc"]) assert.equal(safeUrl(good), good);
  const html = renderBody(
    doc(
      p("<script>alert(1)</script>", [{ type: "link", attrs: { href: "javascript:alert(1)", onclick: "x" } }]),
      { type: "iframe", attrs: { src: "https://evil" } },
      { type: "scriptBlock", content: [p("giữ chữ")] },
      { type: "figure", attrs: { assetId: "abc", alt: '" onerror="alert(1)', caption: "<b>x</b>" } },
      { type: "cta", attrs: { label: "Bấm", url: "javascript:alert(1)" } },
    ),
    { asset },
  );
  assert.ok(!/<script|<iframe|javascript:|<b>/i.test(html));
  assert.ok(!/<[^>]*\son\w+=/i.test(html.replace(/"[^"]*"/g, '""')), "no event handler attribute");
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /giữ chữ/);
  assert.ok(!html.includes("dbs-btn"), "a button without a safe link is not printed");
});

test("brand settings cannot inject CSS and every rule is scoped", () => {
  const css = brandCss({ textColor: "red;}body{display:none", font: "x;}*{}", radius: "9px;}" });
  assert.ok(!css.includes("display:none"));
  assert.equal(cleanBrand({ accentColor: "#ABCDEF" }).accentColor, "#abcdef");
  for (const line of css.split("\n").filter((l) => !l.startsWith("@media"))) for (const sel of line.split("{")[0].split(/,(?![^(]*\))/)) assert.ok(sel.startsWith(".dbs-article"), sel);
});

test("photos, captions, tables, notes and buttons render in document order", () => {
  const html = renderBody(
    doc(p("A"), { type: "figure", attrs: { assetId: "X", caption: "chú X", width: 50, align: "right" } }, p("B"), { type: "table", content: [{ type: "tableRow", content: [{ type: "tableHeader", content: [p("Giá")] }] }] }, { type: "callout", attrs: { tone: "tip" }, content: [p("Mẹo")] }, { type: "gallery", attrs: { columns: 3, items: [{ assetId: "G1" }, { assetId: null, hint: "trống" }, { assetId: "G2" }] } }, { type: "cta", attrs: { label: "Gọi ngay", url: "tel:0905" } }),
    { asset },
  );
  const at = ["<p>A</p>", "/i/X.webp", "chú X", "<p>B</p>", "<th><p>Giá</p></th>", "dbs-tone-tip", "/i/G1.webp", "/i/G2.webp", "Gọi ngay"].map((s) => html.indexOf(s));
  assert.ok(at.every((v, i) => v >= 0 && (i === 0 || v > at[i - 1])), at.join());
  assert.match(html, /dbs-w-50 dbs-al-right/);
  assert.ok(!html.includes("trống"), "an empty place is not shown to readers");
});

test("table of contents follows H2/H3, with unique anchors matching the headings", () => {
  const h = (level: number, text: string) => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });
  const d = doc(h(2, "Giá vé"), h(3, "Đi lại"), h(2, "Giá vé"), h(1, "Kết"));
  assert.deepEqual(headings(d).map((x) => [x.level, x.id]), [[2, "gia-ve"], [3, "di-lai"], [2, "gia-ve-2"], [2, "ket"]]);
  const html = renderBody(d, { asset, toc: true });
  for (const x of headings(d)) assert.ok(html.includes(`href="#${x.id}"`) && html.includes(`id="${x.id}"`));
  assert.equal(html.match(/<ol/g)!.length, html.match(/<\/ol>/g)!.length);
  assert.equal(html.match(/<li/g)!.length, html.match(/<\/li>/g)!.length);
});

test("markdown keeps headings, nested lists, tables and Vietnamese marks; round trip is stable", () => {
  const md = "## Tiêu đề **đậm**\n\nĐoạn *nghiêng* và [liên kết](https://a.vn/x_y) 2 * 3\n\n- một\n- hai\n  - hai a\n  - hai b\n- ba\n\n1. thứ nhất\n2. thứ hai\n\n| Mục | Giá |\n|---|---|\n| Vé | 100 |\n\n> [!TIP]\n> Mẹo nhỏ\n\n[[ảnh: Cầu Rồng ban đêm]]\n\n---";
  const blocks = cleanDoc({ type: "doc", content: markdownToBlocks(md) }).content!;
  assert.deepEqual(blocks.map((b) => b.type), ["heading", "paragraph", "bulletList", "orderedList", "table", "callout", "figure", "horizontalRule"]);
  assert.equal(blocks[2].content!.length, 3);
  assert.equal(blocks[2].content![1].content![1].type, "bulletList");
  assert.equal(blocks[6].attrs!.hint, "Cầu Rồng ban đêm");
  const kept: DocNode[] = [];
  const back = docToMarkdown(blocks, kept);
  assert.deepEqual(kept.map((k) => k.type), ["table", "figure"]);
  const again = markdownToBlocks(back, { kept });
  assert.deepEqual(again.map((b) => b.type), blocks.map((b) => b.type));
  assert.equal(plainText({ type: "doc", content: again }), plainText({ type: "doc", content: blocks }));
});

test("the three templates are valid documents with photo places inside the sections", () => {
  for (const t of builtinTemplates()) {
    assert.deepEqual(cleanDoc(t.contentJson), cleanDoc(cleanDoc(t.contentJson)));
    const types = t.contentJson.content!.map((n) => n.type);
    assert.ok(types.indexOf("figure") < types.lastIndexOf("heading"), "photo places are spread, not at the end");
    assert.equal(types.at(-1), "cta");
  }
});

test("S3 signature matches the example published by AWS", () => {
  const signed = signS3({
    method: "GET",
    url: new URL("https://examplebucket.s3.amazonaws.com/test.txt"),
    headers: { range: "bytes=0-9" },
    bodyHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    region: "us-east-1",
    accessKey: "AKIAIOSFODNN7EXAMPLE",
    secretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    now: new Date("2013-05-24T00:00:00Z"),
  });
  assert.match(signed.authorization, /Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
});

test("webhooks cannot be aimed at private addresses", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) assert.ok(isPrivateIp(ip), ip);
  for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700::1"]) assert.ok(!isPrivateIp(ip), ip);
});
