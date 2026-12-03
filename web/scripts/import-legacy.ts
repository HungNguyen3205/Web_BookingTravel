/**
 * Import data from the legacy app's SQLite file (one JSON-blob "records" table) into the new schema.
 * Idempotent: rows are upserted by id, so it can be re-run right before the final cut-over.
 *
 *   LEGACY_DB=../data/travel.db npm run db:import-legacy
 */
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { getTableColumns, sql, type InferInsertModel } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db, schema } from "../src/db";

type Row = Record<string, unknown>;
const path = process.env.LEGACY_DB ?? "../data/travel.db";
if (!existsSync(path)) {
  console.error(`Legacy database not found at ${path} (set LEGACY_DB)`);
  process.exit(1);
}
const legacy = new DatabaseSync(path, { readOnly: true });
const records = (kind: string): Row[] =>
  (legacy.prepare("SELECT value FROM records WHERE kind=?").all(kind) as { value: string }[]).map((r) =>
    JSON.parse(r.value),
  );

/* ---------- value helpers ---------- */
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : v == null || v === "" ? null : String(v));
const num = (v: unknown, fallback = 0) => (Number.isFinite(Number(v)) && v !== "" && v != null ? Number(v) : fallback);
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const lower = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => {
  const key = String(v ?? "").trim().toLowerCase().replace(/\s+/g, "_") as T;
  return allowed.includes(key) ? key : fallback;
};

/**
 * INSERT … ON CONFLICT (<key>) DO UPDATE every column except the key, id and created_at,
 * so re-running the import refreshes data without rewriting primary keys or creation times.
 */
async function upsert<T extends PgTable>(table: T, rows: InferInsertModel<T>[], key = "id") {
  if (!rows.length) return 0;
  const cols = getTableColumns(table) as Record<string, { name: string }>;
  const set = Object.fromEntries(
    Object.entries(cols)
      .filter(([k]) => ![key, "id", "createdAt"].includes(k))
      .map(([k, col]) => [k, sql.raw(`excluded."${col.name}"`)]),
  );
  /* eslint-disable @typescript-eslint/no-explicit-any -- generic over every table */
  await db
    .insert(table)
    .values(rows as any)
    .onConflictDoUpdate({ target: (cols as any)[key], set: set as any });
  /* eslint-enable @typescript-eslint/no-explicit-any */
  return rows.length;
}

const report: Record<string, number> = {};

/* ---------- users (matched by username: the seed may already have created "admin") ---------- */
report.users = await upsert(
  schema.users,
  records("users").map((u) => ({
    id: String(u.id),
    username: String(u.username),
    passwordHash: String(u.password),
    role: lower(u.role, schema.roleEnum.enumValues, "sales"),
  })),
  "username",
);

/* ---------- settings ---------- */
const site = records("settings").find((s) => s.id === "site");
if (site) {
  report.settings = await upsert(schema.siteSettings, [
    {
      id: "site",
      brand: str(site.brand) ?? "DNDRIVERGUIDE",
      phone: str(site.phone) ?? "",
      whatsapp: str(site.whatsapp) ?? "",
      contact: str(site.contact),
      hero: str(site.hero) ?? "",
      heroVi: str(site.heroVi) ?? "",
      description: str(site.description) ?? "",
      descriptionVi: str(site.descriptionVi) ?? "",
    },
  ]);
}

/* ---------- catalog ---------- */
const legacyServices = records("services");
report.services = await upsert(
  schema.services,
  legacyServices.map((s, i) => ({
    id: String(s.id),
    type: s.type === "transfer" ? ("transfer" as const) : ("tour" as const),
    name: str(s.name) ?? String(s.id),
    nameVi: str(s.nameVi) ?? str(s.name) ?? String(s.id),
    duration: str(s.duration),
    durationVi: str(s.durationVi),
    description: str(s.description),
    descriptionVi: str(s.descriptionVi),
    image: str(s.image),
    price: s.price == null || s.price === "" ? null : num(s.price),
    active: s.active !== false,
    sortOrder: i,
  })),
);
const serviceIds = new Set(legacyServices.map((s) => String(s.id)));

/* ---------- customers (explicit CRM rows + one per distinct booking contact) ---------- */
const customerRows = records("customers").map((c) => ({
  id: String(c.id),
  name: str(c.name) ?? "—",
  contact: str(c.contact),
  nationality: str(c.nationality),
  language: str(c.language),
  source: str(c.source),
  notes: str(c.notes),
}));
const byContact = new Map(customerRows.filter((c) => c.contact).map((c) => [c.contact!.toLowerCase(), c.id]));
const legacyBookings = records("bookings");
for (const b of legacyBookings.filter((b) => day(b.date))) {
  const contact = str(b.contact);
  if (!contact || byContact.has(contact.toLowerCase())) continue;
  const id = crypto.randomUUID();
  customerRows.push({
    id,
    name: str(b.name) ?? "—",
    contact,
    nationality: str(b.nationality),
    language: null,
    source: str(b.source) ?? "website",
    notes: null,
  });
  byContact.set(contact.toLowerCase(), id);
}
report.customers = await upsert(schema.customers, customerRows);

/* ---------- bookings ---------- */
report.bookings = await upsert(
  schema.bookings,
  legacyBookings
    .filter((b) => day(b.date))
    .map((b) => ({
      id: String(b.id),
      serviceId: serviceIds.has(String(b.serviceId)) ? String(b.serviceId) : null,
      serviceName: str(b.service) ?? str(b.serviceId) ?? "—",
      customerId: byContact.get(String(str(b.contact) ?? "").toLowerCase()) ?? null,
      customerName: str(b.name) ?? "—",
      contact: str(b.contact) ?? "",
      nationality: str(b.nationality),
      travelDate: day(b.date)!,
      pickupTime: str(b.time),
      guests: num(b.guests, 1),
      vehicleSeats: num(b.vehicle, 4),
      pickup: str(b.pickup) ?? "",
      destination: str(b.destination),
      notes: str(b.notes),
      source: (str(b.source) ?? "website").toLowerCase(),
      status: lower(b.status, schema.bookingStatusEnum.enumValues, "new"),
      paymentStatus: lower(b.payment, schema.paymentStatusEnum.enumValues, "unpaid"),
      amount: num(b.amount),
      ...(typeof b.createdAt === "string" ? { createdAt: new Date(b.createdAt) } : {}),
    })),
);
const bookingIds = new Set(legacyBookings.map((b) => String(b.id)));

/* ---------- pricing, expenses, CMS ---------- */
report.pricing = await upsert(
  schema.pricing,
  records("pricing").map((p) => ({
    id: String(p.id),
    name: str(p.name) ?? "—",
    serviceId: serviceIds.has(String(p.service)) ? String(p.service) : null,
    route: str(p.service),
    vehicleSeats: p.vehicle ? num(p.vehicle) : null,
    amount: num(p.amount),
    currency: p.currency === "USD" ? ("USD" as const) : ("VND" as const),
    notes: str(p.notes),
  })),
);
report.expenses = await upsert(
  schema.expenses,
  records("expenses").map((x) => ({
    id: String(x.id),
    name: str(x.name) ?? "—",
    bookingId: bookingIds.has(String(x.bookingId)) ? String(x.bookingId) : null,
    amount: num(x.amount),
    spentOn: day(x.date) ?? new Date().toISOString().slice(0, 10),
    notes: str(x.notes),
  })),
);
report.content = await upsert(
  schema.contentBlocks,
  records("content").map((c, i) => ({
    id: String(c.id),
    title: str(c.title) ?? "",
    titleVi: str(c.titleVi),
    body: str(c.body) ?? "",
    bodyVi: str(c.bodyVi),
    published: c.published === true,
    sortOrder: i,
  })),
);

const skipped = legacyBookings.length - report.bookings;
console.table(report);
if (skipped) console.warn(`! Skipped ${skipped} booking(s) without a valid date`);
console.log("✓ Legacy import done");
process.exit(0);
