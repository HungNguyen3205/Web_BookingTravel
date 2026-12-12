"use client";

import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { Field, Input, More, Textarea } from "@/components/admin/ui";
import { deleteCustomer, saveCustomer } from "./actions";

export type CustomerValues = {
  id?: string;
  name: string;
  contact: string | null;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  language: string | null;
  source: string | null;
  notes: string | null;
};

export function CustomerForm({ values }: { values: CustomerValues }) {
  return (
    <EntityForm action={saveCustomer} id={values.id} back="/admin/customers" columns={2}>
      {(e) => (
        <>
          <Field label="Họ tên" error={e.name}>
            <Input name="name" defaultValue={values.name} required />
          </Field>
          <Field label="Liên hệ chính" error={e.contact} hint="WhatsApp / SĐT / Email">
            <Input name="contact" defaultValue={values.contact ?? ""} />
          </Field>
          <Field label="Ghi chú tư vấn" error={e.notes} className="sm:col-span-2">
            <Textarea name="notes" rows={3} defaultValue={values.notes ?? ""} />
          </Field>
          <More open={["email", "phone", "nationality", "language", "source"].some((k) => e[k])} filled={[values.email, values.phone, values.nationality, values.language, values.source].filter(Boolean).length}>
            <Field label="Email" error={e.email}>
              <Input name="email" type="email" defaultValue={values.email ?? ""} />
            </Field>
            <Field label="Điện thoại" error={e.phone}>
              <Input name="phone" type="tel" defaultValue={values.phone ?? ""} />
            </Field>
            <Field label="Quốc tịch" error={e.nationality}>
              <Input name="nationality" defaultValue={values.nationality ?? ""} />
            </Field>
            <Field label="Ngôn ngữ" error={e.language}>
              <Input name="language" defaultValue={values.language ?? ""} />
            </Field>
            <Field label="Nguồn" error={e.source} hint="Website, giới thiệu, đại lý…">
              <Input name="source" defaultValue={values.source ?? ""} />
            </Field>
          </More>
        </>
      )}
    </EntityForm>
  );
}

export function DeleteCustomer({ id, name }: { id: string; name: string }) {
  return <DeleteForm action={deleteCustomer} id={id} what={`khách hàng ${name}`} />;
}
