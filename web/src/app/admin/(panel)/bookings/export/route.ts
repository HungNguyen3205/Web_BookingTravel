import { exportBookings, filtersFrom } from "@/lib/admin/bookings";
import { bookingStatus, paymentStatus, sourceLabel } from "@/lib/admin/labels";
import { audit, AuthError, requireAction } from "@/lib/auth/dal";

/** CSV of the bookings matching the list filters. UTF-8 BOM so Excel shows Vietnamese correctly. */
export async function GET(request: Request) {
  let user;
  try {
    user = await requireAction("bookings");
  } catch (e) {
    if (e instanceof AuthError) return new Response(e.message, { status: 401 });
    throw e;
  }
  const filters = filtersFrom(Object.fromEntries(new URL(request.url).searchParams));
  const rows = await exportBookings(filters);

  const header = ["Mã", "Ngày đi", "Giờ đón", "Khách", "Liên hệ", "Dịch vụ", "Số khách", "Loại xe", "Điểm đón", "Điểm đến", "Trạng thái", "Thanh toán", "Giá (VND)", "Nguồn", "Ghi chú", "Tạo lúc"];
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // block spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = rows.map((b) =>
    [
      b.id,
      b.travelDate,
      b.pickupTime,
      b.customerName,
      b.contact,
      b.serviceName,
      b.guests,
      b.vehicleSeats,
      b.pickup,
      b.destination,
      bookingStatus[b.status].label,
      paymentStatus[b.paymentStatus].label,
      b.amount,
      sourceLabel(b.source),
      b.notes,
      b.createdAt.toISOString(),
    ]
      .map(cell)
      .join(","),
  );
  await audit(user.id, "export", "booking", null, { filters, rows: rows.length });
  const csv = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bookings-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
