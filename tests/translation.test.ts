import assert from "node:assert/strict";
import { test, mock } from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveText } from "../src/lib/i18n";

test("Vietnamese-only content falls back for EN and KO; editor translations win", () => {
  assert.deepEqual(resolveText("en", "", "Xin chào", null), { text: "Xin chào", source: "vi" });
  assert.deepEqual(resolveText("ko", "", "Xin chào", null), { text: "Xin chào", source: "vi" });
  assert.deepEqual(resolveText("ko", "", "Xin chào", "안녕하세요"), { text: "안녕하세요", source: null });
  assert.deepEqual(resolveText("vi", "Hello", "", null), { text: "Hello", source: "en" });
});

const serverTest = process.execArgv.some((arg) => arg.includes("react-server")) ? test : test.skip;
serverTest("Gemini translation preserves variables, reuses cache, and stops after quota", async () => {
  const originalCwd = process.cwd();
  const directory = await mkdtemp(join(tmpdir(), "gemini-translation-test-"));
  process.chdir(directory);
  process.env.GEMINI_API_KEY = "test-key";
  const { translate, validTranslation, TranslationError } = await import("../src/lib/translation");
  const input = [{ id: "greeting", text: "Hello {name}, 10 guests" }];
  assert.equal(validTranslation(input, [{ id: "greeting", text: "Xin chào {name}, 10 khách" }]), true);
  assert.equal(validTranslation(input, [{ id: "greeting", text: "Xin chào bạn, 10 khách" }]), false);
  assert.equal(validTranslation(input, [{ id: "wrong", text: "Xin chào {name}, 10 khách" }]), false);
  assert.equal(validTranslation([{ id: "vi", text: "Xin chào {{price}} %s" }], [{ id: "vi", text: "Hello {{price}} %s" }]), true);
  let calls = 0;
  const fetchMock = mock.method(globalThis, "fetch", async (_url: RequestInfo | URL, options?: RequestInit) => {
    calls++;
    const prompt = JSON.parse(options!.body as string).contents[0].parts[0].text as string;
    const items = prompt.includes("ngôn ngữ đích: ko") ? [{ id: "vi", text: "안녕하세요 {{price}} %s" }] : prompt.includes("ngôn ngữ đích: en") ? [{ id: "vi", text: "Hello {{price}} %s" }] : [{ id: "greeting", text: "Xin chào {name}, 10 khách" }];
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items }) }] } }] });
  });
  try {
    assert.deepEqual(await translate("en", "vi", input), [{ id: "greeting", text: "Xin chào {name}, 10 khách" }]);
    assert.deepEqual(await translate("en", "vi", input), [{ id: "greeting", text: "Xin chào {name}, 10 khách" }]);
    assert.equal(calls, 1);
    assert.deepEqual(await translate("vi", "en", [{ id: "vi", text: "Xin chào {{price}} %s" }]), [{ id: "vi", text: "Hello {{price}} %s" }]);
    assert.deepEqual(await translate("vi", "ko", [{ id: "vi", text: "Xin chào {{price}} %s" }]), [{ id: "vi", text: "안녕하세요 {{price}} %s" }]);
    assert.equal(calls, 3);
    const saved = JSON.parse(await readFile(join(directory, "data", "gemini-translations.json"), "utf8"));
    assert.equal(Object.values(saved.entries).length, 3);
    assert.equal(JSON.stringify(saved).includes("Hello {name}"), false);
    fetchMock.mock.mockImplementation(async () => { calls++; return new Response("", { status: 429 }); });
    await assert.rejects(translate("en", "vi", [{ id: "new", text: "Another message" }]), (error) => error instanceof TranslationError && error.code === "quota");
    await assert.rejects(translate("en", "vi", [{ id: "later", text: "One more message" }]), (error) => error instanceof TranslationError && error.code === "quota");
    assert.equal(calls, 4);
  } finally {
    fetchMock.mock.restore();
    delete process.env.GEMINI_API_KEY;
    process.chdir(originalCwd);
    await rm(directory, { recursive: true, force: true });
  }
});
