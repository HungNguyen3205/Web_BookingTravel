"use client";

import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { Field, Input, More, Select, Textarea } from "@/components/admin/ui";
import { deletePricing, savePricing } from "./actions";

export type PricingValues = {
  id?: string;
  name: string;
  serviceId: string | null;
  route: string | null;
  vehicleSeats: number | null;
  amount: number;
  currency: string;
  notes: string | null;
};

export function PricingForm({ values, services }: { values: PricingValues; services: { id: string; name: string }[] }) {
  return (
    <EntityForm action={savePricing} id={values.id} back="/admin/pricing">
      {(e) => (
        <>
          <Field label="Tên bảng giá" error={e.name} hint="Ví dụ: Đón sân bay — xe 7 chỗ — mùa cao điểm" className="sm:col-span-2">
            <Input name="name" defaultValue={values.name} required />
          </Field>
          <div className="grid grid-cols-[1fr_110px] gap-3">
            <Field label="Giá" error={e.amount}>
              <Input name="amount" type="number" min={0} step={1000} inputMode="numeric" defaultValue={values.amount} required />
            </Field>
            <Field label="Tiền tệ" error={e.currency}>
              <Select name="currency" defaultValue={values.currency}>
                <option value="VND">VND</option>
                <option value="USD">USD</option>
              </Select>
            </Field>
          </div>
          <Field label="Phụ phí / mùa / điều kiện" error={e.notes} className="sm:col-span-2">
            <Textarea name="notes" rows={2} defaultValue={values.notes ?? ""} />
          </Field>
          <More columns={3} label="Gắn dịch vụ / tuyến / loại xe (không bắt buộc)" open={["serviceId", "route", "vehicleSeats"].some((k) => e[k])} filled={[values.serviceId, values.route, values.vehicleSeats].filter(Boolean).length}>
            <Field label="Dịch vụ" error={e.serviceId}>
              <Select name="serviceId" defaultValue={values.serviceId ?? ""}>
                <option value="">— Không gắn dịch vụ —</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tuyến / mô tả" error={e.route}>
              <Input name="route" defaultValue={values.route ?? ""} placeholder="Đà Nẵng → Huế" />
            </Field>
            <Field label="Loại xe" error={e.vehicleSeats}>
              <Select name="vehicleSeats" defaultValue={values.vehicleSeats ?? ""}>
                <option value="">Mọi loại xe</option>
                {[4, 7, 16, 29, 45].map((n) => (
                  <option key={n} value={n}>
                    {`${n} chỗ`}
                  </option>
                ))}
              </Select>
            </Field>
          </More>
        </>
      )}
    </EntityForm>
  );
}

export function DeletePricing({ id, name }: { id: string; name: string }) {
  return <DeleteForm action={deletePricing} id={id} what={`bảng giá “${name}”`} />;
}
