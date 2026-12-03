import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requirePage } from "@/lib/auth/dal";
import { UserForm } from "../user-forms";

export const metadata: Metadata = { title: "Tài khoản" };

export default async function UserPage({ params }: PageProps<"/admin/users/[id]">) {
  const me = await requirePage("users");
  const { id } = await params;
  const [user] = await db
    .select({ id: schema.users.id, username: schema.users.username, fullName: schema.users.fullName, role: schema.users.role, active: schema.users.active })
    .from(schema.users)
    .where(eq(schema.users.id, id));
  if (!user) notFound();
  return (
    <>
      <PageHeader title={user.username} description={user.fullName ?? undefined} />
      <UserForm values={user} isSelf={user.id === me.id} />
    </>
  );
}
