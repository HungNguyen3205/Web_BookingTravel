"use client";

import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { Card, Field, Input, Textarea } from "@/components/admin/ui";
import { deleteBlock, saveBlock, saveSettings } from "./actions";

export type BlockValues = { id?: string; title: string; titleVi: string | null; body: string; bodyVi: string | null; published: boolean; sortOrder: number };

export function BlockForm({ values }: { values: BlockValues }) {
  return (
    <EntityForm action={saveBlock} id={values.id} back="/admin/content">
      {(e) => (
        <>
          <Field label="Tiêu đề (EN)" error={e.title}>
            <Input name="title" defaultValue={values.title} required />
          </Field>
          <Field label="Tiêu đề (VI)" error={e.titleVi}>
            <Input name="titleVi" defaultValue={values.titleVi ?? ""} />
          </Field>
          <Field label="Nội dung (EN)" error={e.body}>
            <Textarea name="body" rows={8} defaultValue={values.body} required />
          </Field>
          <Field label="Nội dung (VI)" error={e.bodyVi} hint="Để trống sẽ dùng bản tiếng Anh">
            <Textarea name="bodyVi" rows={8} defaultValue={values.bodyVi ?? ""} />
          </Field>
          <Field label="Thứ tự" error={e.sortOrder}>
            <Input name="sortOrder" type="number" min={0} defaultValue={values.sortOrder} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" name="published" defaultChecked={values.published} className="h-4 w-4 accent-[#0b1e3a]" />
            Xuất bản trên trang chủ
          </label>
        </>
      )}
    </EntityForm>
  );
}

export function DeleteBlock({ id, title }: { id: string; title: string }) {
  return <DeleteForm action={deleteBlock} id={id} what={`mục “${title}”`} />;
}

export type SettingsValues = {
  brand: string;
  phone: string;
  whatsapp: string;
  zalo: string | null;
  contact: string | null;
  hero: string;
  heroVi: string;
  description: string;
  descriptionVi: string;
};

export function SettingsForm({ values }: { values: SettingsValues }) {
  return (
    <EntityForm action={saveSettings} bare>
      {(e) => (
        <>
          <Card title="Liên hệ">
            <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Thương hiệu" error={e.brand}>
                <Input name="brand" defaultValue={values.brand} required />
              </Field>
              <Field label="Người liên hệ" error={e.contact}>
                <Input name="contact" defaultValue={values.contact ?? ""} />
              </Field>
              <Field label="Hotline hiển thị" error={e.phone}>
                <Input name="phone" defaultValue={values.phone} required />
              </Field>
              <Field label="Số WhatsApp" error={e.whatsapp} hint="Gồm mã quốc gia, chỉ số">
                <Input name="whatsapp" defaultValue={values.whatsapp} inputMode="numeric" required />
              </Field>
              <Field label="Số Zalo" error={e.zalo}>
                <Input name="zalo" defaultValue={values.zalo ?? ""} inputMode="numeric" />
              </Field>
            </div>
          </Card>
          <Card title="Trang chủ (song ngữ)">
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Tiêu đề lớn (EN)" error={e.hero} hint="2 từ cuối hiển thị nghiêng màu vàng">
                <Input name="hero" defaultValue={values.hero} required />
              </Field>
              <Field label="Tiêu đề lớn (VI)" error={e.heroVi}>
                <Input name="heroVi" defaultValue={values.heroVi} required />
              </Field>
              <Field label="Mô tả (EN)" error={e.description}>
                <Textarea name="description" rows={3} defaultValue={values.description} required />
              </Field>
              <Field label="Mô tả (VI)" error={e.descriptionVi}>
                <Textarea name="descriptionVi" rows={3} defaultValue={values.descriptionVi} required />
              </Field>
            </div>
          </Card>
        </>
      )}
    </EntityForm>
  );
}
