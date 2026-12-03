import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { expenseCategories, isMonth } from "@/lib/admin/finance";
import { requirePage } from "@/lib/auth/dal";
import { todayInVietnam } from "@/lib/booking";
import { ExpenseForm } from "../../finance-forms";

export const metadata: Metadata = { title: "Thêm khoản chi" };

export default async function NewExpensePage({ searchParams }: PageProps<"/admin/finance/expenses/new">) {
  await requirePage("expenses");
  const sp = await searchParams;
  const today = todayInVietnam();
  // default to today, or the 1st of the month being viewed if that is not the current month
  const spentOn = isMonth(sp.month) && sp.month !== today.slice(0, 7) ? `${sp.month}-01` : today;
  const bookingId = typeof sp.booking === "string" ? sp.booking : null;
  return (
    <>
      <PageHeader title="Thêm khoản chi" />
      <ExpenseForm categories={expenseCategories} values={{ name: "", category: null, bookingId, amount: 0, spentOn, notes: null }} />
    </>
  );
}
