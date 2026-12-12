"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { DeleteForm, EntityForm } from "@/components/admin/entity-form";
import { Alert, Button, Field, Input, More, Select, Textarea } from "@/components/admin/ui";
import type { ActionState } from "@/lib/admin/action";
import { addPayment, deleteExpense, deletePayment, saveExpense } from "./actions";

export type ExpenseValues = { id?: string; name: string; category: string | null; bookingId: string | null; amount: number; spentOn: string; notes: string | null };

export function ExpenseForm({ values, categories }: { values: ExpenseValues; categories: string[] }) {
  return (
    <EntityForm action={saveExpense} id={values.id} back={`/admin/finance?month=${values.spentOn.slice(0, 7)}`}>
      {(e) => (
        <>
          <Field label="Nội dung" error={e.name} className="sm:col-span-2">
            <Input name="name" defaultValue={values.name} required placeholder="Đổ xăng chuyến Huế" />
          </Field>
          <Field label="Số tiền (VND)" error={e.amount}>
            <Input name="amount" type="number" min={0} step={1000} inputMode="numeric" defaultValue={values.amount || ""} required />
          </Field>
          <Field label="Ngày chi" error={e.spentOn}>
            <Input name="spentOn" type="date" defaultValue={values.spentOn} required />
          </Field>
          <More columns={2} open={["category", "bookingId", "notes"].some((k) => e[k])} filled={[values.category, values.bookingId, values.notes].filter(Boolean).length}>
            <Field label="Hạng mục" error={e.category}>
              <Input name="category" list="expense-categories" defaultValue={values.category ?? ""} />
              <datalist id="expense-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
            <Field label="Mã booking (nếu có)" error={e.bookingId} hint="Gắn chi phí vào chuyến cụ thể">
              <Input name="bookingId" defaultValue={values.bookingId ?? ""} placeholder="DN-…" className="uppercase" />
            </Field>
            <Field label="Ghi chú" error={e.notes} className="sm:col-span-2">
              <Textarea name="notes" rows={3} defaultValue={values.notes ?? ""} />
            </Field>
          </More>
        </>
      )}
    </EntityForm>
  );
}

export function DeleteExpense({ id }: { id: string }) {
  return <DeleteForm action={deleteExpense} id={id} what="khoản chi này" />;
}

export function DeletePaymentButton({ id }: { id: string }) {
  return <DeleteForm action={deletePayment} id={id} what="khoản thu này" />;
}

/** Inline "record a payment" form on the booking page; clears itself after a successful save. */
export function PaymentForm({ bookingId, today, methods }: { bookingId: string; today: string; methods: Record<string, string> }) {
  const [state, run, pending] = useActionState<ActionState, FormData>(addPayment, {});
  const form = useRef<HTMLFormElement>(null);
  const e = state.errors ?? {};
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);
  return (
    <form
      ref={form}
      noValidate
      className="grid gap-3 border-t border-line p-5 sm:grid-cols-2"
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => run(data));
      }}
    >
      <input type="hidden" name="bookingId" value={bookingId} />
      <div className="grid grid-cols-[1fr_110px] gap-2 sm:col-span-2">
        <Field label="Số tiền" error={e.amount}>
          <Input name="amount" type="number" min={0} step={1000} inputMode="numeric" required />
        </Field>
        <Field label="Tiền tệ">
          <Select name="currency" defaultValue="VND">
            <option>VND</option>
            <option>USD</option>
          </Select>
        </Field>
      </div>
      <Field label="Hình thức" error={e.method}>
        <Select name="method" defaultValue="cash">
          {Object.entries(methods).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Ngày thu" error={e.paidOn}>
        <Input name="paidOn" type="date" defaultValue={today} required />
      </Field>
      <Field label="Ghi chú" error={e.note} className="sm:col-span-2">
        <Input name="note" placeholder="Cọc / thanh toán cuối chuyến…" />
      </Field>
      <div className="flex items-center justify-between gap-3 sm:col-span-2">
        <span className="text-xs">{state.message && <span className={state.ok ? "text-emerald-700" : "text-rose-700"}>{state.message}</span>}</span>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Đang lưu…" : "Ghi nhận khoản thu"}
        </Button>
      </div>
      {state.message && !state.ok && !Object.keys(e).length && (
        <div className="sm:col-span-2">
          <Alert>{state.message}</Alert>
        </div>
      )}
    </form>
  );
}
