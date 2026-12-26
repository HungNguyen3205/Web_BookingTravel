import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { test } from "node:test";
import { ApiError } from "../src/components/blog/client";
import { Saver, type Fields, type SaveMode } from "../src/components/blog/editor/saver";

const make = () => {
  const now: Fields = { title: "A", excerpt: "", contentJson: { type: "doc", content: [{ type: "paragraph" }] }, coverAssetId: null, category: "", tags: [], author: "", seo: {} };
  const kept = new Map<string, string>();
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
  const calls: { version: number; mode: SaveMode; fields: Partial<Fields> }[] = [];
  const server = { version: 1, fail: null as Error | null, delay: 0 };
  const states: string[] = [];
  const saver = new Saver({
    id: "x",
    version: 1,
    read: () => now,
    store,
    delay: 15,
    saved: () => {},
    send: async (version, mode, fields) => {
      calls.push({ version, mode, fields: structuredClone(fields) });
      await wait(server.delay);
      if (server.fail) throw server.fail;
      if (version !== server.version) throw new ApiError("version_conflict", "x", 409, { version: server.version, updatedBy: "B", updatedAt: "" });
      return { version: ++server.version };
    },
  });
  saver.subscribe(() => states.push(saver.state.kind));
  return { now, kept, calls, server, states, saver };
};

test("typing is saved once after a pause; “saved” appears only after the server answered", async () => {
  const t = make();
  t.server.delay = 30;
  for (const c of ["Ph", "Phở", "Phở bò"]) {
    t.now.title = c;
    t.saver.touch();
  }
  assert.equal(t.saver.state.kind, "dirty");
  await wait(30);
  assert.equal(t.saver.state.kind, "saving");
  await wait(60);
  assert.deepEqual(t.states.filter((s, i, a) => s !== a[i - 1]), ["dirty", "saving", "saved"]);
  assert.deepEqual(t.calls, [{ version: 1, mode: "auto", fields: { title: "Phở bò" } }]);
  assert.equal(t.kept.size, 0);
});

test("text typed while a save is under way is sent next, with the new version", async () => {
  const t = make();
  t.server.delay = 25;
  t.now.title = "một";
  const done = t.saver.flush();
  await wait(5);
  t.now.title = "một hai";
  t.saver.touch();
  assert.equal(await done, true);
  assert.deepEqual(t.calls.map((c) => [c.version, c.fields.title]), [[1, "một"], [2, "một hai"]]);
  assert.equal(t.saver.state.kind, "saved");
  await wait(40);
  assert.equal(t.calls.length, 2);
});

test("13: a failed save says so, keeps a copy in the browser, and recovers", async () => {
  const t = make();
  t.server.fail = new ApiError("network", "Mất mạng");
  t.now.title = "chưa lưu";
  assert.equal(await t.saver.flush(), false);
  assert.deepEqual(t.saver.state, { kind: "error", message: "Mất mạng" });
  assert.ok(!t.states.includes("saved"));
  assert.equal(JSON.parse(t.kept.get("dbs:unsaved:x")!).fields.title, "chưa lưu");
  assert.equal(t.saver.recover()!.fields.title, "chưa lưu");
  t.server.fail = null;
  assert.equal(await t.saver.flush(), true);
  assert.equal(t.kept.size, 0);
  t.saver.close();
});

test("14: a conflict stops autosave until the person decides; keeping mine sends everything on top of the newer version", async () => {
  const t = make();
  t.server.version = 5;
  t.now.title = "của tôi";
  assert.equal(await t.saver.flush(), false);
  assert.equal(t.saver.state.kind, "conflict");
  t.now.title = "của tôi nữa";
  t.saver.touch();
  await wait(40);
  assert.equal(t.calls.length, 1);
  assert.equal(await t.saver.flush("overwrite"), true);
  assert.deepEqual([t.calls[1].version, t.calls[1].mode, Object.keys(t.calls[1].fields).length], [5, "overwrite", 8]);
  assert.equal(t.saver.version, 6);
});

test("opening an article, or the empty line the editor adds, is not a change", async () => {
  const t = make();
  t.now.contentJson = { type: "doc", content: [{ type: "paragraph" }, { type: "paragraph" }] };
  t.saver.touch();
  await wait(30);
  assert.equal(t.calls.length, 0);
  assert.equal(t.saver.state.kind, "saved");
});
