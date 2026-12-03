import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { expenseCategories } from "@/lib/admin/finance";
import { requirePage } from "@/lib/auth/dal";
import { DeleteExpense, ExpenseForm } from "../../finance-forms";

export const metadata: Metadata = { title: "Khoản chi" };

export default async function ExpensePage({ params }: PageProps<"/admin/finance/expenses/[id]">) {
  await requirePage("expenses");
  const { id } = await params;
  const [expense] = await db.select().from(schema.expenses).where(eq(schema.expenses.id, id));
  if (!expense) notFound();
  return (
    <>
      <PageHeader title={expense.name} actions={<DeleteExpense id={expense.id} />} />
      <ExpenseForm categories={expenseCategories} values={expense} />
    </>
  );
}
