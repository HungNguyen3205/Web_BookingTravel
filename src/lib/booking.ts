import { randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";

export const VEHICLE_SEATS = [4, 7, 16] as const;
export const MAX_GUESTS = 15;

/** Error codes; the UI translates them. */
export type BookingError = "service" | "date" | "guests" | "seats" | "pickup" | "contact" | "invalid";

/** Today's date in Vietnam (UTC+7), so "future date" matches what the guest sees. */
export const todayInVietnam = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

export const bookingInput = z
  .object({
    serviceId: z.string().trim().min(1, "service"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "date")
      .refine((d) => !Number.isNaN(Date.parse(d)) && d >= todayInVietnam(), "date"),
    time: z
      .string()
      .regex(/^(\d{2}:\d{2})?$/, "invalid")
      .optional()
      .transform((v) => v || null),
    guests: z.coerce.number().int("guests").min(1, "guests").max(MAX_GUESTS, "guests"),
    vehicle: z.coerce.number().refine((v) => (VEHICLE_SEATS as readonly number[]).includes(v), "seats"),
    pickup: z.string().trim().min(1, "pickup").max(250, "pickup"),
    destination: text(250),
    name: z.string().trim().min(1, "contact").max(120, "contact"),
    contact: z.string().trim().min(1, "contact").max(160, "contact"),
    nationality: text(100),
    notes: text(2000),
  })
  // one seat is the driver's
  .refine((b) => b.guests <= b.vehicle - 1, { message: "seats", path: ["vehicle"] });

export type BookingInput = z.infer<typeof bookingInput>;

export function parseBooking(raw: Record<string, unknown>):
  | { ok: true; data: BookingInput }
  | { ok: false; error: BookingError } {
  const result = bookingInput.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  const code = result.error.issues[0]?.message as BookingError | undefined;
  return { ok: false, error: code && code.length < 12 ? code : "invalid" };
}

export const newReference = () => `DN-${randomBytes(5).toString("hex").toUpperCase()}`;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** CRM link: reuse the customer with the same contact (case-insensitive), otherwise create one. */
export async function findOrCreateCustomer(
  tx: Tx,
  input: { name: string; contact: string; nationality?: string | null; source: string },
) {
  const [existing] = await tx
    .select({ id: schema.customers.id })
    .from(schema.customers)
    .where(eq(sql`lower(${schema.customers.contact})`, input.contact.toLowerCase()))
    .limit(1);
  if (existing) return existing.id;
  const [created] = await tx
    .insert(schema.customers)
    .values({ name: input.name, contact: input.contact, nationality: input.nationality ?? null, source: input.source })
    .returning({ id: schema.customers.id });
  return created.id;
}

/**
 * Save a booking request: checks the service, links (or creates) the CRM customer by contact,
 * and snapshots the service name and list price. Runs in one transaction.
 */
export async function createBooking(input: BookingInput, source = "website") {
  return db.transaction(async (tx) => {
    const [service] = await tx
      .select({ id: schema.services.id, name: schema.services.name, price: schema.services.price })
      .from(schema.services)
      .where(and(eq(schema.services.id, input.serviceId), eq(schema.services.active, true)));
    if (!service) return { ok: false as const, error: "service" as BookingError };

    const customerId = await findOrCreateCustomer(tx, { ...input, source });

    const [booking] = await tx
      .insert(schema.bookings)
      .values({
        id: newReference(),
        serviceId: service.id,
        serviceName: service.name,
        customerId,
        customerName: input.name,
        contact: input.contact,
        nationality: input.nationality,
        travelDate: input.date,
        pickupTime: input.time,
        guests: input.guests,
        vehicleSeats: input.vehicle,
        pickup: input.pickup,
        destination: input.destination,
        notes: input.notes,
        source,
        amount: service.price ?? 0,
      })
      .returning({ id: schema.bookings.id, status: schema.bookings.status, serviceName: schema.bookings.serviceName });
    return { ok: true as const, booking };
  });
}
