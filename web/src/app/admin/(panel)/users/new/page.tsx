import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/dal";
import { UserForm } from "../user-forms";

export const metadata: Metadata = { title: "Thêm nhân viên" };

export default async function NewUserPage() {
  await requirePage("users");
  return (
    <>
      <PageHeader title="Thêm nhân viên tour" description="Vai trò “Nhân viên tour” được chọn sẵn: xem tour và danh sách khách đăng ký." />
      <UserForm isSelf={false} values={{ username: "", fullName: null, role: "dispatcher", active: true }} />
    </>
  );
}
