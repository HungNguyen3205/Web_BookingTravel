import { requestPulse } from "@/lib/admin/pulse";
import { getCurrentUser } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";

/** Polled by the admin panel every ~25 s: unhandled request count + latest arrivals. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "bookings")) return Response.json({ error: "unauthorized" }, { status: 401 });
  return Response.json(await requestPulse(), { headers: { "cache-control": "no-store" } });
}
