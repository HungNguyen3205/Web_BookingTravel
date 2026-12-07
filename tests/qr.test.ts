import assert from "node:assert/strict";
import { test } from "node:test";
import { encodeQr } from "../src/lib/qr";

test("QR encoder picks the smallest version and draws the three finder patterns", () => {
  const short = encodeQr("hi", "L");
  assert.equal(short.size, 21); // version 1
  const zalo = encodeQr("https://zalo.me/84788989234", "H");
  assert.equal(zalo.size, 33); // version 4 at level H
  const { size, dark } = zalo;
  for (const [x, y] of [
    [0, 0],
    [size - 7, 0],
    [0, size - 7],
  ]) {
    // 7×7 finder: dark ring, light ring, dark 3×3 centre
    for (let i = 0; i < 7; i++) {
      assert.equal(dark[y][x + i], true);
      assert.equal(dark[y + 6][x + i], true);
    }
    assert.equal(dark[y + 1][x + 1], false);
    assert.equal(dark[y + 3][x + 3], true);
  }
  // timing pattern alternates between the finders
  for (let i = 8; i < size - 8; i++) assert.equal(dark[6][i], i % 2 === 0);
  // dark module next to the bottom-left format area
  assert.equal(dark[size - 8][8], true);
});

test("longer text moves to a larger version and too long text is refused", () => {
  assert.ok(encodeQr("x".repeat(120), "M").size > encodeQr("x".repeat(20), "M").size);
  assert.throws(() => encodeQr("x".repeat(400), "H"));
});
