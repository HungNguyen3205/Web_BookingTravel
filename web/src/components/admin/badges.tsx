import { bookingStatus, paymentStatus } from "@/lib/admin/labels";
import { Badge } from "./ui";

export const BookingStatusBadge = ({ status }: { status: keyof typeof bookingStatus }) => (
  <Badge tone={bookingStatus[status].tone}>{bookingStatus[status].label}</Badge>
);
export const PaymentBadge = ({ status }: { status: keyof typeof paymentStatus }) => (
  <Badge tone={paymentStatus[status].tone}>{paymentStatus[status].label}</Badge>
);
