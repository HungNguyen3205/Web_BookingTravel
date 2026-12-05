import assert from "node:assert/strict";
import { test } from "node:test";
import { createBookingPrefill, isTravelDate, mergeTripNotes, parseTripPrompt, serviceForTrip, vehicleForGuests, type TripDraft } from "../src/lib/trip-planner";
import { resolveSiteOrigin } from "../src/lib/site-url";

const today = "2026-12-05";
const draft: TripDraft = { destinations: ["hoian", "hue"], date: "2026-12-12", guests: 4, style: "Thư thái", language: "Tiếng Anh", prompt: "Gia đình có trẻ nhỏ" };

test("planner chooses enough passenger seats, accounting for the driver", () => {
  assert.equal(vehicleForGuests(3), "4");
  assert.equal(vehicleForGuests(4), "7");
  assert.equal(vehicleForGuests(6), "7");
  assert.equal(vehicleForGuests(7), "16");
  assert.equal(vehicleForGuests(15), "16");
  assert.throws(() => vehicleForGuests(16), RangeError);
  assert.throws(() => vehicleForGuests(2.5), RangeError);
});

test("only calendar dates from the current Vietnam date are accepted", () => {
  assert.equal(isTravelDate(today, today), true);
  assert.equal(isTravelDate("2026-12-04", today), false);
  assert.equal(isTravelDate("2027-02-30", today), false);
  assert.equal(isTravelDate("2028-02-29", today), true);
  assert.equal(isTravelDate("2026-13-01", today), false);
});

test("draft maps to an active tour, never an inactive service or a transfer", () => {
  assert.equal(serviceForTrip(["bana"], ["bana", "custom"]), "bana");
  assert.equal(serviceForTrip(["bana"], ["custom"]), "custom");
  assert.equal(serviceForTrip(["hoian", "hue"], ["heritage", "custom"]), "custom");
  assert.equal(serviceForTrip(["bana"], ["airport", "private-car"]), undefined);
  assert.equal(serviceForTrip(["bana"], ["hue"]), undefined);
});

test("applying the same plan twice retains the guest's existing notes", () => {
  const merged = mergeTripNotes("Cần ghế cho bé", "Bản phác thảo: Hội An");
  assert.equal(mergeTripNotes(merged, "Bản phác thảo: Hội An"), merged);
  assert.match(merged, /^Cần ghế cho bé/);
  assert.match(merged, /Bản phác thảo: Hội An$/);
});

test("planner transfers the actual wishes and leaves personal details to the booking form", () => {
  const result = createBookingPrefill(draft, ["custom", "bana"], "vi", today);
  assert.ok(result);
  assert.equal(result.serviceId, "custom");
  assert.equal(result.vehicle, "7");
  assert.equal(result.destination, "Hội An · Huế");
  assert.match(result.notes, /Gia đình có trẻ nhỏ/);
  assert.match(result.notes, /cần xác nhận/);
  assert.equal("name" in result, false);
  assert.equal("contact" in result, false);
  assert.equal("pickup" in result, false);
});

test("incomplete drafts cannot be applied and notes stay within the booking limit", () => {
  assert.equal(createBookingPrefill({ ...draft, destinations: [] }, ["custom"], "vi", today), null);
  assert.equal(createBookingPrefill({ ...draft, date: "2026-12-01" }, ["custom"], "vi", today), null);
  assert.equal(createBookingPrefill({ ...draft, guests: 16 }, ["custom"], "vi", today), null);
  assert.equal(createBookingPrefill(draft, [], "vi", today), null);
  for (const locale of ["vi", "en", "ko"] as const) {
    const result = createBookingPrefill({ ...draft, prompt: "x".repeat(3000), language: "y".repeat(1000), style: "z".repeat(1000) }, ["custom"], locale, today);
    assert.ok(result && result.notes.length <= 2000);
  }
});

test("public SEO origins never fall back to localhost in production", () => {
  for (const value of [undefined, "", "not a URL", "http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000", "http://foo.localhost:3000", "javascript:alert(1)"]) {
    assert.equal(resolveSiteOrigin(value, true), "https://www.danangdriverguide.com");
  }
  assert.equal(resolveSiteOrigin("https://www.danangdriverguide.com/vi?test=1", true), "https://www.danangdriverguide.com");
  assert.equal(resolveSiteOrigin("http://localhost:3000", false), "http://localhost:3000");
});

test("smart prompt parser extracts destinations, guests, style, and guide language across VI, EN, KO", () => {
  const viParsed = parseTripPrompt("Gia đình 5 người muốn đi Hội An, Cầu Vàng và Huế, cần HDV tiếng Anh", "vi");
  assert.deepEqual(viParsed.destinations, ["hoian", "hue", "bana"]);
  assert.equal(viParsed.guests, 5);
  assert.equal(viParsed.style, "Phù hợp gia đình");
  assert.equal(viParsed.language, "Tiếng Anh");

  const enParsed = parseTripPrompt("Couple looking for Da Nang and Hoi An culinary heritage tour", "en");
  assert.deepEqual(enParsed.destinations, ["danang", "hoian"]);
  assert.equal(enParsed.guests, 2);
  assert.equal(enParsed.style, "Culture & local food");

  const koParsed = parseTripPrompt("부모님과 6명 바나힐 호이안 한국어 가이드 투어", "ko");
  assert.deepEqual(koParsed.destinations, ["hoian", "bana"]);
  assert.equal(koParsed.guests, 6);
  assert.equal(koParsed.style, "가족과 함께");
  assert.equal(koParsed.language, "한국어");

  // Out-of-range guest count is ignored safely
  const overflow = parseTripPrompt("20 guests going to Hue", "en");
  assert.deepEqual(overflow.destinations, ["hue"]);
  assert.equal(overflow.guests, undefined);
});
