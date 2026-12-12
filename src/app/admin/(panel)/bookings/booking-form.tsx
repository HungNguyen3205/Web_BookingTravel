"use client";

import { startTransition, useActionState } from "react";
import { Alert, Button, Card, Field, Input, LinkButton, More, Select, Textarea } from "@/components/admin/ui";
import type { BookingOptions } from "@/lib/admin/bookings";
import { bookingSources, bookingStatus, paymentStatus } from "@/lib/admin/labels";
import { saveBooking, type FormState } from "./actions";

export type BookingFormValues = {
  id?: string;
  serviceId: string;
  customerName: string;
  contact: string;
  nationality: string | null;
  travelDate: string;
  pickupTime: string | null;
  guests: number;
  vehicleSeats: number;
  pickup: string;
  destination: string | null;
  notes: string | null;
  source: string;
  status: string;
  paymentStatus: string;
  amount: number;
};

const SEAT_PRESETS = [4, 7, 16, 29, 45];

export function BookingForm({ values, options }: { values: BookingFormValues; options: BookingOptions }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBooking, {});
  const e = state.errors ?? {};
  const hiddenError = ["pickupTime", "pickup", "destination", "vehicleSeats", "nationality", "source", ...(values.id ? [] : ["status", "paymentStatus"])].some((k) => e[k]);
  const seats = SEAT_PRESETS.includes(values.vehicleSeats) ? SEAT_PRESETS : [...SEAT_PRESETS, values.vehicleSeats].sort((a, b) => a - b);

  return (
    <form
      // submit manually so React keeps the typed values when validation fails
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-6"
      noValidate
    >
      {values.id && <input type="hidden" name="id" value={values.id} />}
      {state.message && <Alert tone={state.ok ? "green" : "red"}>{state.message}</Alert>}

      <Card>
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Tên khách" error={e.customerName}>
            <Input name="customerName" defaultValue={values.customerName} required />
          </Field>
          <Field label="WhatsApp / SĐT / Email" error={e.contact}>
            <Input name="contact" defaultValue={values.contact} required />
          </Field>
          <Field label="Dịch vụ" error={e.serviceId}>
            <Select name="serviceId" defaultValue={values.serviceId} required>
              <option value="">Chọn dịch vụ</option>
              {options.services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.active ? "" : " (đang ẩn)"}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ngày đi" error={e.travelDate}>
            <Input name="travelDate" type="date" defaultValue={values.travelDate} required />
          </Field>
          <Field label="Số khách" error={e.guests}>
            <Input name="guests" type="number" min={1} max={60} defaultValue={values.guests} required />
          </Field>
          <Field label="Giá chốt (VND)" error={e.amount}>
            <Input name="amount" type="number" min={0} step={1000} inputMode="numeric" defaultValue={values.amount || ""} placeholder="0" />
          </Field>
          {values.id && (
            <>
              <StatusSelect value={values.status} error={e.status} />
              <PaymentSelect value={values.paymentStatus} error={e.paymentStatus} />
            </>
          )}
          <Field label="Ghi chú" error={e.notes} className="sm:col-span-2 lg:col-span-3">
            <Textarea name="notes" rows={2} defaultValue={values.notes ?? ""} placeholder="Yêu cầu của khách, điểm đón, giờ đón…" />
          </Field>

          <More columns={3} open={hiddenError} filled={[values.pickupTime, values.pickup, values.destination, values.nationality].filter(Boolean).length}>
            <Field label="Giờ đón" error={e.pickupTime}>
              <Input name="pickupTime" type="time" defaultValue={values.pickupTime ?? ""} />
            </Field>
            <Field label="Điểm đón" error={e.pickup}>
              <Input name="pickup" defaultValue={values.pickup} />
            </Field>
            <Field label="Điểm đến" error={e.destination}>
              <Input name="destination" defaultValue={values.destination ?? ""} />
            </Field>
            <Field label="Loại xe" error={e.vehicleSeats} hint="Tự chọn xe vừa đủ nếu ít chỗ hơn số khách">
              <Select name="vehicleSeats" defaultValue={values.vehicleSeats}>
                {seats.map((n) => (
                  <option key={n} value={n}>
                    {`${n} chỗ`}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Quốc tịch" error={e.nationality}>
              <Input name="nationality" defaultValue={values.nationality ?? ""} />
            </Field>
            <Field label="Nguồn" error={e.source}>
              <Select name="source" defaultValue={values.source}>
                {Object.entries(bookingSources).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            {!values.id && (
              <>
                <StatusSelect value={values.status} error={e.status} />
                <PaymentSelect value={values.paymentStatus} error={e.paymentStatus} />
              </>
            )}
          </More>
        </div>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-3 border-t border-line bg-ivory/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <LinkButton href="/admin/bookings" variant="ghost">
          Về danh sách
        </LinkButton>
        <Button type="submit" disabled={pending}>
          {pending ? "Đang lưu…" : values.id ? "Lưu thay đổi" : "Tạo booking"}
        </Button>
      </div>
    </form>
  );
}

function StatusSelect({ value, error }: { value: string; error?: string }) {
  return (
    <Field label="Trạng thái" error={error}>
      <Select name="status" defaultValue={value}>
        {Object.entries(bookingStatus).map(([k, v]) => (
          <option key={k} value={k}>
            {v.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function PaymentSelect({ value, error }: { value: string; error?: string }) {
  return (
    <Field label="Thanh toán" error={error}>
      <Select name="paymentStatus" defaultValue={value}>
        {Object.entries(paymentStatus).map(([k, v]) => (
          <option key={k} value={k}>
            {v.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}
