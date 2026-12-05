import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ---------- enums ---------- */
export const roleEnum = pgEnum("role", ["admin", "manager", "sales", "dispatcher", "accountant", "marketing"]);
export const serviceTypeEnum = pgEnum("service_type", ["tour", "transfer"]);
export const bookingStatusEnum = pgEnum("booking_status", [
  "new",
  "consulting",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
]);
export const paymentStatusEnum = pgEnum("payment_status", ["unpaid", "partial", "paid"]);
export const currencyEnum = pgEnum("currency", ["VND", "USD"]);

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const money = (name: string) => bigint(name, { mode: "number" });
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ---------- auth ---------- */
export const users = pgTable("users", {
  id: id(),
  username: text("username").notNull().unique(),
  fullName: text("full_name"),
  /** scrypt "salt:hash" — same format as the legacy app so imported accounts keep working */
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("sales"),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

export const sessions = pgTable(
  "sessions",
  {
    /** sha256 of the cookie token — the raw token is never stored */
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/* ---------- website ---------- */
export const siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey().default("site"),
  brand: text("brand").notNull(),
  phone: text("phone").notNull(),
  whatsapp: text("whatsapp").notNull(),
  zalo: text("zalo"),
  contact: text("contact"),
  hero: text("hero").notNull(),
  heroVi: text("hero_vi").notNull(),
  description: text("description").notNull(),
  descriptionVi: text("description_vi").notNull(),
  updatedAt: timestamps.updatedAt,
});

export const contentBlocks = pgTable("content_blocks", {
  id: id(),
  title: text("title").notNull(),
  titleVi: text("title_vi"),
  body: text("body").notNull(),
  bodyVi: text("body_vi"),
  published: boolean("published").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

/* ---------- catalog ---------- */
export const services = pgTable(
  "services",
  {
    /** human-readable slug, e.g. "5-day", "airport" */
    id: text("id").primaryKey(),
    type: serviceTypeEnum("type").notNull(),
    name: text("name").notNull(),
    nameVi: text("name_vi").notNull(),
    duration: text("duration"),
    durationVi: text("duration_vi"),
    description: text("description"),
    descriptionVi: text("description_vi"),
    image: text("image"),
    /** null = "personalized quote" */
    price: money("price"),
    active: boolean("active").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("services_type_idx").on(t.type, t.active)],
);

export const itineraryDays = pgTable(
  "itinerary_days",
  {
    id: serial("id").primaryKey(),
    serviceId: text("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    dayNumber: smallint("day_number").notNull(),
    title: text("title").notNull(),
    titleVi: text("title_vi").notNull(),
    details: text("details").notNull(),
    detailsVi: text("details_vi").notNull(),
    image: text("image"),
  },
  (t) => [uniqueIndex("itinerary_service_day_uq").on(t.serviceId, t.dayNumber)],
);

export const pricing = pgTable("pricing", {
  id: id(),
  name: text("name").notNull(),
  serviceId: text("service_id").references(() => services.id, { onDelete: "set null" }),
  /** free-text route when not tied to a catalog service, e.g. "Da Nang → Hue" */
  route: text("route"),
  vehicleSeats: smallint("vehicle_seats"),
  amount: money("amount").notNull(),
  currency: currencyEnum("currency").notNull().default("VND"),
  notes: text("notes"),
  ...timestamps,
});

/* ---------- operations ---------- */
export const customers = pgTable(
  "customers",
  {
    id: id(),
    name: text("name").notNull(),
    contact: text("contact"),
    email: text("email"),
    phone: text("phone"),
    nationality: text("nationality"),
    language: text("language"),
    source: text("source"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("customers_contact_idx").on(t.contact)],
);

export const bookings = pgTable(
  "bookings",
  {
    /** public reference shown to the guest, e.g. "DN-0E3C074BFC" */
    id: text("id").primaryKey(),
    serviceId: text("service_id").references(() => services.id, { onDelete: "set null" }),
    /** snapshot of the service name at booking time */
    serviceName: text("service_name").notNull(),
    customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    contact: text("contact").notNull(),
    nationality: text("nationality"),
    travelDate: date("travel_date").notNull(),
    pickupTime: text("pickup_time"),
    guests: smallint("guests").notNull(),
    vehicleSeats: smallint("vehicle_seats").notNull(),
    pickup: text("pickup").notNull(),
    destination: text("destination"),
    notes: text("notes"),
    source: text("source").notNull().default("website"),
    status: bookingStatusEnum("status").notNull().default("new"),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
    amount: money("amount").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index("bookings_date_idx").on(t.travelDate),
    index("bookings_status_idx").on(t.status),
    index("bookings_customer_idx").on(t.customerId),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    bookingId: text("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    amount: money("amount").notNull(),
    currency: currencyEnum("currency").notNull().default("VND"),
    method: text("method"),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    note: text("note"),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [index("payments_booking_idx").on(t.bookingId)],
);

export const expenses = pgTable(
  "expenses",
  {
    id: id(),
    name: text("name").notNull(),
    category: text("category"),
    bookingId: text("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    amount: money("amount").notNull(),
    spentOn: date("spent_on").notNull().default(sql`CURRENT_DATE`),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("expenses_date_idx").on(t.spentOn), index("expenses_booking_idx").on(t.bookingId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    data: jsonb("data"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_entity_idx").on(t.entity, t.entityId)],
);

/* ---------- relations (for db.query.* with joins) ---------- */
export const servicesRelations = relations(services, ({ many }) => ({
  itinerary: many(itineraryDays),
  bookings: many(bookings),
}));
export const itineraryRelations = relations(itineraryDays, ({ one }) => ({
  service: one(services, { fields: [itineraryDays.serviceId], references: [services.id] }),
}));
export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  service: one(services, { fields: [bookings.serviceId], references: [services.id] }),
  customer: one(customers, { fields: [bookings.customerId], references: [customers.id] }),
  payments: many(payments),
  expenses: many(expenses),
}));
export const customersRelations = relations(customers, ({ many }) => ({ bookings: many(bookings) }));
export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, { fields: [payments.bookingId], references: [bookings.id] }),
}));
export const expensesRelations = relations(expenses, ({ one }) => ({
  booking: one(bookings, { fields: [expenses.bookingId], references: [bookings.id] }),
}));
export const usersRelations = relations(users, ({ many }) => ({ sessions: many(sessions) }));
export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));
