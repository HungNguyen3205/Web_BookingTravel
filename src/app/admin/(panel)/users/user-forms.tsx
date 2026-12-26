"use client";

import { EntityForm } from "@/components/admin/entity-form";
import { Field, Input, Select } from "@/components/admin/ui";
import { roleLabels } from "@/lib/auth/permissions";
import { saveUser, updateAccount } from "./actions";

export type UserValues = { id?: string; username: string; fullName: string | null; role: string; active: boolean };

const roleHints: Record<string, string> = {
  admin: "Toàn quyền, gồm quản lý tài khoản",
  manager: "Mọi mục trừ tài khoản",
  sales: "Booking, khách hàng",
  dispatcher: "Xem tour và danh sách khách đăng ký, cập nhật booking",
  accountant: "Booking, tài chính",
  marketing: "Dịch vụ, nội dung, cài đặt web, bảng giá",
  blog: "Chỉ Blog Studio, theo website được giao (Blog Studio → Thành viên)",
};

export function UserForm({ values, isSelf }: { values: UserValues; isSelf: boolean }) {
  return (
    <EntityForm action={saveUser} id={values.id} back="/admin/users">
      {(e) => (
        <>
          <Field label="Tên đăng nhập" error={e.username}>
            <Input name="username" defaultValue={values.username} required autoComplete="off" />
          </Field>
          <Field label="Họ tên" error={e.fullName}>
            <Input name="fullName" defaultValue={values.fullName ?? ""} />
          </Field>
          <Field label="Vai trò" error={e.role} hint={isSelf ? "Bạn không thể đổi vai trò của chính mình" : undefined}>
            <Select name="role" defaultValue={values.role}>
              {Object.entries(roleLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {`${v} — ${roleHints[k]}`}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label={values.id ? "Mật khẩu mới" : "Mật khẩu"}
            error={e.password}
            hint={values.id ? "Để trống nếu không đổi. Đổi mật khẩu sẽ đăng xuất người dùng." : "Tối thiểu 12 ký tự"}
          >
            <Input name="password" type="password" autoComplete="new-password" />
          </Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="active" defaultChecked={values.active} className="h-4 w-4 accent-[#0b1e3a]" />
            Đang hoạt động (bỏ chọn để khóa tài khoản và đăng xuất ngay)
          </label>
        </>
      )}
    </EntityForm>
  );
}

export function AccountForm({ fullName }: { fullName: string | null }) {
  return (
    <EntityForm action={updateAccount} columns={1}>
      {(e) => (
        <>
          <Field label="Họ tên" error={e.fullName}>
            <Input name="fullName" defaultValue={fullName ?? ""} autoComplete="name" />
          </Field>
          <Field label="Mật khẩu mới" error={e.newPassword} hint="Để trống nếu chỉ đổi họ tên. Tối thiểu 12 ký tự.">
            <Input name="newPassword" type="password" autoComplete="new-password" />
          </Field>
          <Field label="Nhập lại mật khẩu mới" error={e.confirmPassword}>
            <Input name="confirmPassword" type="password" autoComplete="new-password" />
          </Field>
          <Field label="Mật khẩu hiện tại (bắt buộc)" error={e.currentPassword}>
            <Input name="currentPassword" type="password" autoComplete="current-password" required />
          </Field>
        </>
      )}
    </EntityForm>
  );
}
