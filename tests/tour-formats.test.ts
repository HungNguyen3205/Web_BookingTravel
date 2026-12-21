import assert from "node:assert/strict";
import test from "node:test";
import { parseDuration } from "../src/lib/tour-categories";
import { formatLabelVi, isTourFormat, TOUR_FORMATS, tourFormats } from "../src/lib/tour-formats";

test("format names exist in every language and staff see Vietnamese labels", () => {
  for (const f of TOUR_FORMATS) for (const lang of ["en", "vi", "ko"] as const) assert.ok(tourFormats[f].name[lang].length > 0);
  assert.equal(formatLabelVi("join"), "Tour ghép");
  assert.equal(formatLabelVi("group"), "Tour đoàn");
});

test("only known formats pass from the URL or a form", () => {
  assert.ok(isTourFormat("join"));
  assert.ok(!isTourFormat("vip"));
  assert.ok(!isTourFormat(null));
});

test("/tours?cat=join selects the join-in tours", () => {
  assert.equal(parseDuration("join", undefined), "join");
  assert.equal(parseDuration("nope", undefined), "all");
  assert.equal(parseDuration("join", "3"), "3");
});
