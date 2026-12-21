import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { defaultItinerary, defaultServices } from "../src/db/seed-data";
import { customerTourById, customerTours } from "../src/lib/customer-tours";
import { agencyJsonLd, tourJsonLd } from "../src/lib/seo";
import { viewDays, viewService } from "../src/lib/views";
import type { CatalogService, ItineraryDay } from "../src/lib/catalog";

test("all seven customer products have the requested durations and complete routes", () => {
  // 7 owner routes + the Hue jeep tour + 3 partner experiences
  assert.equal(customerTours.length, 11);
  assert.equal(new Set(defaultServices.map((tour) => tour.id)).size, 16);
  const jeep = customerTourById.get("jeep-hue")!;
  assert.ok(jeep.featured);
  for (const place of ["Uncle Ho", "Ru Cha", "Tam Giang", "Thuan An"]) assert.ok(jeep.stops.some((stop) => stop.name.en.includes(place)), place);
  for (const [id, days, nights] of [["6-day", 6, 5], ["5-day", 5, 4], ["4-day", 4, 3], ["2-day", 2, 1]] as const) {
    const tour = customerTourById.get(id)!;
    assert.equal(tour.days, days);
    assert.equal(tour.nights, nights);
    assert.equal(tour.stops.length, days);
  }
  assert.equal(customerTourById.get("countryside")!.days, null);
  assert.equal(customerTourById.get("countryside")!.stops.length, 7);
  const afternoon = customerTourById.get("heritage")!;
  for (const time of ["13:00", "14:00", "15:30", "17:00", "19:00–20:00"]) {
    assert.ok(afternoon.stops.some((stop) => stop.name.en.includes(time)), time);
  }
  assert.match(afternoon.overview.en, /at your own expense/);
  const countryside = customerTourById.get("countryside")!.stops.map((stop) => stop.name.en).join(" ");
  for (const place of ["Thanh Ha", "Kim Bong", "Tra Que", "Duck Farm", "Thu Bon"]) assert.ok(countryside.includes(place));
  assert.doesNotMatch(customerTourById.get("5-day")!.stops.map((stop) => stop.text.en).join(" "), /My Son/);
});

test("every route is editable, localized and references existing photos", () => {
  assert.equal(defaultItinerary.length, 47);
  for (const tour of customerTours) {
    assert.equal(defaultItinerary.filter((day) => day.serviceId === tour.id).length, tour.stops.length);
    for (const locale of ["en", "vi", "ko"] as const) {
      assert.ok(tour.name[locale] && tour.duration[locale] && tour.description[locale] && tour.overview[locale]);
      for (const stop of tour.stops) assert.ok(stop.name[locale] && stop.text[locale]);
    }
    for (const image of [tour.image, ...tour.stops.map((stop) => stop.image)]) {
      assert.ok(existsSync(new URL(`../public/images/${image}`, import.meta.url)), image);
    }
    for (const stop of tour.stops) {
      assert.ok(stop.name.en.length <= 120 && stop.name.vi.length <= 120);
      assert.ok(stop.text.en.length <= 1000 && stop.text.vi.length <= 1000);
    }
  }
  assert.equal(defaultServices.filter((tour) => tour.featured).length, 7);
  // public prices: none stored for any default product (pages say "Contact us")
  assert.ok(defaultServices.every((tour) => tour.price == null));
  assert.ok(defaultServices.filter((tour) => tour.featured).every((tour) => tour.type === "tour" && tour.price == null));
});

const row = (id: string): CatalogService => {
  const value = defaultServices.find((tour) => tour.id === id)!;
  return { id, type: value.type, name: value.name, nameVi: value.nameVi, nameKo: null,
    duration: value.duration ?? null, durationVi: value.durationVi ?? null, durationKo: null,
    description: value.description ?? null, descriptionVi: value.descriptionVi ?? null, descriptionKo: null,
    image: value.image ?? null, days: null, price: value.price ?? null, featured: value.featured ?? false, joinTour: false, program: null };
};
const itinerary = (id: string): ItineraryDay[] => defaultItinerary.filter((day) => day.serviceId === id).map((day) => ({
  serviceId: day.serviceId, dayNumber: day.dayNumber, title: day.title, titleVi: day.titleVi, titleKo: null,
  details: day.details, detailsVi: day.detailsVi, detailsKo: null, image: day.image ?? null,
}));

test("admin-selected photos override tour defaults, with independent daily photos for each package", () => {
  const edited = { ...row("6-day"), image: "places/hue-2.jpg" };
  assert.equal(viewService("vi", edited).image, edited.image);
  assert.equal(viewService("vi", { ...edited, image: null }).image, customerTourById.get("6-day")!.image);
  assert.equal(viewService("vi", { ...edited, image: "brand.webp" }).image, "brand.webp");
  const days = itinerary("6-day");
  days[0].image = "places/hue-2.jpg";
  assert.equal(viewDays("vi", days)[0].image, days[0].image);
  days[0].image = "day-3.webp";
  assert.equal(viewDays("vi", days)[0].image, "day-3.webp");
  assert.equal(viewDays("vi", itinerary("5-day"))[1].title, "Bà Nà Hills");
  assert.equal(viewDays("vi", itinerary("6-day"))[5].title, "Tạm biệt Đà Nẵng");
});

test("Korean pages translate the supplied routes but never hide later admin edits", () => {
  assert.equal(viewService("ko", row("4-day")).name, customerTourById.get("4-day")!.name.ko);
  assert.equal(viewService("ko", { ...row("4-day"), name: "A new custom name" }).name, "A new custom name");
  const days = itinerary("4-day");
  assert.equal(viewDays("ko", days)[0].title, customerTourById.get("4-day")!.stops[0].name.ko);
  days[0].title = "New airport pickup plan";
  days[0].details = "New route agreed with the guest";
  assert.equal(viewDays("ko", days)[0].title, days[0].title);
  assert.equal(viewDays("ko", days)[0].details, days[0].details);
});

test("every customer tour has complete highlights, philosophy quote, and accurate structured data", () => {
  assert.equal(customerTourById.get("countryside")!.name.en, "Peaceful Countryside & Nature Discovery Tour");
  for (const tour of customerTours) {
    // partner experiences publish only what the offer states (4 highlights); owner routes have 6
    assert.equal(tour.whyChoose.length, ["son-tra-sea", "jeep-adventure", "scent-workshop"].includes(tour.id) ? 4 : 6, tour.id);
    for (const locale of ["en", "vi", "ko"] as const) {
      assert.ok(tour.quote.heading[locale] && tour.quote.body[locale], `${tour.id}:${locale}`);
      assert.ok(tour.includesNote?.[locale], `${tour.id}:${locale}:note`);
      for (const item of tour.whyChoose) assert.ok(item.title[locale] && item.body[locale], `${tour.id}:${locale}:why`);
    }
  }
  const agency = agencyJsonLd("vi", { phone: "+84 788 989 234", description: "EN", descriptionVi: "VI" });
  assert.equal(agency["@type"], "TravelAgency");
  assert.equal(agency.telephone, "+84 788 989 234");
  const noPriceTrip = tourJsonLd("vi", { id: "6-day", name: "6N5D", description: "Desc", image: "places/ba-na-hills-2.jpg", price: null }, [{ name: "Day 1", text: "Airport" }], { phone: "+84 788 989 234" });
  assert.equal("offers" in noPriceTrip, false);
  const pricedTrip = tourJsonLd("vi", { id: "6-day", name: "6N5D", description: "Desc", image: "places/ba-na-hills-2.jpg", price: 5000000 }, [], { phone: "+84 788 989 234" });
  assert.equal(pricedTrip.offers?.price, 5000000);
});
