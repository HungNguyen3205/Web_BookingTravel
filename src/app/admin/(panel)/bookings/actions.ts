"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { adminBookingInput, fieldErrors, getBooking, type FieldErrors } from "@/lib/admin/bookings";
import { audit, AuthError, requireAction } from "@/lib/auth/dal";
import { findOrCreateCustomer, newReference } from "@/lib/booking";

export type FormState = { ok?: boolean; message?: string; errors?: FieldErrors };

async function authorize(module: "bookings") {
  try {
    return { user: await requireAction(module) };
  } catch (e) {
    if (e instanceof AuthError) return { error: e.message };
    throw e;
  }
}

/** Create (no id) or update (id) a booking from the full booking form. */
export async function saveBooking(_prev: FormState, form: FormData): Promise<FormState> {
  const auth = await authorize("bookings");
  if (!auth.user) return { message: auth.error };

  const id = String(form.get("id") ?? "") || null;
  const parsed = adminBookingInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Vui lòng kiểm tra lại các trường được đánh dấu." };
  const data = parsed.data;

  const existing = id ? await getBooking(id) : null;
  if (id && !existing) return { message: "Booking không tồn tại hoặc đã bị xóa." };

  const [service] = await db.select({ id: schema.services.id, name: schema.services.name }).from(schema.services).where(eq(schema.services.id, data.serviceId));
  if (!service) return { errors: { serviceId: "Dịch vụ không tồn tại" } };

  const values = {
    serviceId: service.id,
    serviceName: existing && existing.serviceId === service.id ? existing.serviceName : service.name,
    customerName: data.customerName,
    contact: data.contact,
    nationality: data.nationality,
    travelDate: data.travelDate,
    pickupTime: data.pickupTime,
    guests: data.guests,
    vehicleSeats: data.vehicleSeats,
    pickup: data.pickup,
    destination: data.destination,
    notes: data.notes,
    source: data.source,
    status: data.status,
    paymentStatus: data.paymentStatus,
    amount: data.amount,
  };

  const bookingId = await db.transaction(async (tx) => {
    const contactChanged = !existing || existing.contact.toLowerCase() !== data.contact.toLowerCase();
    const customerId = contactChanged
      ? await findOrCreateCustomer(tx, { name: data.customerName, contact: data.contact, nationality: data.nationality, source: data.source })
      : existing.customerId;
    if (existing) {
      await tx.update(schema.bookings).set({ ...values, customerId }).where(eq(schema.bookings.id, existing.id));
      return existing.id;
    }
    const [created] = await tx
      .insert(schema.bookings)
      .values({ id: newReference(), ...values, customerId })
      .returning({ id: schema.bookings.id });
    return created.id;
  });

  await audit(auth.user.id, existing ? "update" : "create", "booking", bookingId, existing ? diff(existing, values) : values);
  redirect(`/admin/bookings/${bookingId}?saved=1`);
}

/** Only the fields that actually changed, for the audit trail. */
function diff(before: Record<string, unknown>, after: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(after)
      .filter(([k, v]) => String(before[k] ?? "") !== String(v ?? ""))
      .map(([k, v]) => [k, { from: before[k] ?? null, to: v }]),
  );
}
