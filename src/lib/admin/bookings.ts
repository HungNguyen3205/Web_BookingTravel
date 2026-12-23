import "server-only";
import { and, asc, count, desc, eq, gte, ilike, lte, notInArray, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { todayInVietnam } from "@/lib/booking";
import { bookingSources, closedStatuses, type BookingStatus } from "./labels";

const { bookings, services } = schema;
export const PAGE_SIZE = 25;

/* ---------- validation ---------- */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .optional()
    .transform((v) => v || null);

export const adminBookingInput = z
  .object({
    serviceId: z.string().min(1, "Chọn dịch vụ"),
    customerName: z.string().trim().min(1, "Nhập tên khách").max(120),
    contact: z.string().trim().min(1, "Nhập liên hệ").max(160),
    nationality: optionalText(100),
    travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Chọn ngày đi"),
    pickupTime: z
      .string()
      .regex(/^(\d{2}:\d{2})?$/, "Giờ không hợp lệ")
      .optional()
      .transform((v) => v || null),
    guests: z.coerce.number().int().min(1, "Ít nhất 1 khách").max(60, "Tối đa 60 khách"),
    vehicleSeats: z.coerce.number().int().min(2).max(60),
    pickup: z.string().trim().max(250).optional().default(""),
    destination: optionalText(250),
    notes: optionalText(2000),
    source: z.enum(Object.keys(bookingSources) as [keyof typeof bookingSources, ...(keyof typeof bookingSources)[]]),
    status: z.enum(schema.bookingStatusEnum.enumValues),
    paymentStatus: z.enum(schema.paymentStatusEnum.enumValues),
    amount: z.coerce.number().int("Số tiền phải là số nguyên").min(0, "Không được âm"),
  })
  // The vehicle is a folded-away detail: when it is too small for the party, take the smallest one that fits.
  .transform((b) => (b.guests <= b.vehicleSeats - 1 ? b : { ...b, vehicleSeats: [4, 7, 16, 29, 45].find((n) => n - 1 >= b.guests) ?? 61 }))
  .refine((b) => b.guests <= b.vehicleSeats - 1, { message: "Loại xe không đủ chỗ cho số khách", path: ["vehicleSeats"] });
export type AdminBookingInput = z.infer<typeof adminBookingInput>;

export type FieldErrors = Partial<Record<string, string>>;
export const fieldErrors = (error: z.ZodError): FieldErrors =>
  Object.fromEntries(error.issues.map((i) => [String(i.path[0] ?? "form"), i.message]));

/* ---------- queries ---------- */

export type BookingFilters = { q?: string; status?: string; service?: string; from?: string; to?: string; page?: number };

type SearchParams = Record<string, string | string[] | undefined>;
const param = (sp: SearchParams, k: string) => (typeof sp[k] === "string" && sp[k] ? (sp[k] as string) : undefined);
const isoDate = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

/** URL search params → validated filters (shared by the list page and the CSV export). */
export function filtersFrom(sp: SearchParams): BookingFilters {
  return {
    q: param(sp, "q")?.slice(0, 100),
    status: param(sp, "status"),
    from: isoDate(param(sp, "from")),
    to: isoDate(param(sp, "to")),
    service: param(sp, "service")?.slice(0, 60),
    page: Math.min(10_000, Math.max(1, Number(param(sp, "page") ?? 1) || 1)),
  };
}

function whereFor(f: BookingFilters): SQL | undefined {
  const q = f.q?.trim();
  return and(
    q
      ? or(
          ilike(bookings.id, `%${q}%`),
          ilike(bookings.customerName, `%${q}%`),
          ilike(bookings.contact, `%${q}%`),
          ilike(bookings.pickup, `%${q}%`),
          ilike(bookings.serviceName, `%${q}%`),
        )
      : undefined,
    f.status && (schema.bookingStatusEnum.enumValues as readonly string[]).includes(f.status)
      ? eq(bookings.status, f.status as BookingStatus)
      : undefined,
    f.from ? gte(bookings.travelDate, f.from) : undefined,
    f.to ? lte(bookings.travelDate, f.to) : undefined,
    f.service ? eq(bookings.serviceId, f.service) : undefined,
  );
}

const listColumns = {
  id: bookings.id,
  customerName: bookings.customerName,
  contact: bookings.contact,
  serviceName: bookings.serviceName,
  travelDate: bookings.travelDate,
  pickupTime: bookings.pickupTime,
  guests: bookings.guests,
  vehicleSeats: bookings.vehicleSeats,
  pickup: bookings.pickup,
  destination: bookings.destination,
  status: bookings.status,
  paymentStatus: bookings.paymentStatus,
  amount: bookings.amount,
  source: bookings.source,
  notes: bookings.notes,
  createdAt: bookings.createdAt,
};

export async function listBookings(f: BookingFilters) {
  const where = whereFor(f);
  const page = Math.max(1, f.page ?? 1);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select(listColumns)
      .from(bookings)
      .where(where)
      .orderBy(desc(bookings.travelDate), desc(bookings.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(bookings).where(where),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Same filters, no paging — for CSV export. */
export async function exportBookings(f: BookingFilters) {
  return db
    .select(listColumns)
    .from(bookings)
    .where(whereFor(f))
    .orderBy(desc(bookings.travelDate))
    .limit(10_000);
}

export async function getBooking(id: string) {
  const [row] = await db.select().from(bookings).where(eq(bookings.id, id));
  return row ?? null;
}

/** Choices for booking forms: all services. */
export async function bookingOptions() {
  const serviceRows = await db
    .select({ id: services.id, name: services.name, active: services.active, price: services.price })
    .from(services)
    .orderBy(asc(services.sortOrder));
  return { services: serviceRows };
}
export type BookingOptions = Awaited<ReturnType<typeof bookingOptions>>;

/* ---------- dashboard ---------- */

export async function dashboardStats() {
  const today = todayInVietnam();
  const weekEnd = new Date(Date.parse(`${today}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
  const open = notInArray(bookings.status, closedStatuses);

  // money figures come from lib/admin/finance.monthSummary (payment-based)
  const [[totals], upcoming] = await Promise.all([
    db
      .select({
        all: count(),
        fresh: sql<number>`count(*) filter (where ${bookings.status} = 'new')`.mapWith(Number),
        today: sql<number>`count(*) filter (where ${bookings.travelDate} = ${today} and ${bookings.status} <> 'cancelled')`.mapWith(Number),
      })
      .from(bookings),
    db
      .select(listColumns)
      .from(bookings)
      .where(and(gte(bookings.travelDate, today), lte(bookings.travelDate, weekEnd), open))
      .orderBy(asc(bookings.travelDate), sql`${bookings.pickupTime} asc nulls last`)
      .limit(12),
  ]);
  return { today, totals, upcoming };
}

/**
 * Every service with how many people registered: bookings (not cancelled), total guests,
 * upcoming trips, new requests waiting, and the next travel date.
 */
export async function tourBoard() {
  const today = todayInVietnam();
  const live = sql`${bookings.status} <> 'cancelled'`;
  const ahead = sql`${bookings.travelDate} >= ${today} and ${bookings.status} not in ('completed','cancelled')`;
  const rows = await db
    .select({
      id: services.id,
      type: services.type,
      name: services.nameVi,
      nameEn: services.name,
      duration: services.durationVi,
      image: services.image,
      price: services.price,
      active: services.active,
      featured: services.featured,
      joinTour: services.joinTour,
      days: services.days,
      registrations: sql<number>`count(${bookings.id}) filter (where ${live})`.mapWith(Number),
      guests: sql<number>`coalesce(sum(${bookings.guests}) filter (where ${live}), 0)`.mapWith(Number),
      upcoming: sql<number>`count(${bookings.id}) filter (where ${ahead})`.mapWith(Number),
      waiting: sql<number>`count(${bookings.id}) filter (where ${bookings.status} = 'new')`.mapWith(Number),
      next: sql<string | null>`min(${bookings.travelDate}) filter (where ${ahead})`,
    })
    .from(services)
    .leftJoin(bookings, eq(bookings.serviceId, services.id))
    .groupBy(services.id)
    .orderBy(asc(services.sortOrder), asc(services.name));
  return { today, rows };
}
export type TourBoardRow = Awaited<ReturnType<typeof tourBoard>>["rows"][number];
