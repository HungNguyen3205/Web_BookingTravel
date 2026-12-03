"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import { Alert, Button, Card, LinkButton } from "./ui";

export type FormResult = { ok?: boolean; message?: string; errors?: Partial<Record<string, string>> };
type Action = (prev: FormResult, form: FormData) => Promise<FormResult>;
export type Errors = Partial<Record<string, string>>;

/**
 * Admin create/edit form shell. Submits manually so React keeps typed values when the
 * action returns validation errors; children render fields and receive per-field errors.
 */
export function EntityForm({
  action,
  id,
  back,
  submitLabel = "Lưu",
  columns = 2,
  bare = false,
  children,
}: {
  action: Action;
  id?: string;
  back?: string;
  submitLabel?: string;
  columns?: 1 | 2 | 3;
  /** render fields without the surrounding card (caller provides its own sections) */
  bare?: boolean;
  children: (errors: Errors) => ReactNode;
}) {
  const [state, run, pending] = useActionState<FormResult, FormData>(action, {});
  const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" }[columns];
  const fields = children(state.errors ?? {});
  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {id && <input type="hidden" name="id" value={id} />}
      {state.message && <Alert tone={state.ok ? "green" : "red"}>{state.message}</Alert>}
      {bare ? (
        fields
      ) : (
        <Card>
          <div className={`grid gap-4 p-5 ${grid}`}>{fields}</div>
        </Card>
      )}
      <div className="flex justify-end gap-3">
        {back && (
          <LinkButton href={back} variant="ghost">
            Hủy
          </LinkButton>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Đang lưu…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Delete with a confirm prompt; shows the action's refusal message (e.g. "still in use"). */
export function DeleteForm({ action, id, what, label = "Xóa" }: { action: Action; id: string; what: string; label?: string }) {
  const [state, run, pending] = useActionState<FormResult, FormData>(action, {});
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (!confirm(`${label} ${what}? Không thể hoàn tác.`)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="danger" disabled={pending}>
        {pending ? "Đang xử lý…" : label}
      </Button>
      {state.message && <p className="max-w-sm text-right text-xs text-rose-700">{state.message}</p>}
    </form>
  );
}
