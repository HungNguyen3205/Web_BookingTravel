import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { getCurrentUser } from "@/lib/auth/dal";
import { roleLabels } from "@/lib/auth/permissions";
import { AccountForm } from "../users/user-forms";

export const metadata: Metadata = { title: "Tài khoản của tôi" };

/** Every signed-in staff member can update their own name and password here. */
export default async function AccountPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  return (
    <div className="max-w-xl">
      <PageHeader title="Tài khoản của tôi" description={`${me.username} · ${roleLabels[me.role]}`} />
      <AccountForm fullName={me.fullName} />
    </div>
  );
}
