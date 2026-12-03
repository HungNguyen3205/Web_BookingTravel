import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { bookingOptions } from "@/lib/admin/bookings";
import { requirePage } from "@/lib/auth/dal";
import { todayInVietnam } from "@/lib/booking";
import { BookingForm } from "../booking-form";

export const metadata: Metadata = { title: "Tạo booking" };

export default async function NewBookingPage({ searchParams }: PageProps<"/admin/bookings/new">) {
  await requirePage("bookings");
  const [options, sp] = await Promise.all([bookingOptions(), searchParams]);
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayInVietnam();
  return (
    <>
      <PageHeader title="Tạo booking" description="Nhập booking nhận qua điện thoại, WhatsApp, Zalo hoặc đối tác." />
      <BookingForm
        options={options}
        values={{
          serviceId: "",
          customerName: "",
          contact: "",
          nationality: null,
          travelDate: date,
          pickupTime: null,
          guests: 2,
          vehicleSeats: 7,
          pickup: "",
          destination: null,
          notes: null,
          source: "phone",
          status: "confirmed",
          paymentStatus: "unpaid",
          amount: 0,
        }}
      />
    </>
  );
}
