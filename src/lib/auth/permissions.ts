/** Role → admin modules. Shared by server checks and the sidebar (no server-only imports here). */
export const modules = [
  "dashboard",
  "bookings",
  "customers",
  "pricing",
  "expenses",
  "services",
  "content",
  "settings",
  "users",
] as const;
export type Module = (typeof modules)[number];

export const roles = ["admin", "manager", "sales", "dispatcher", "accountant", "marketing", "blog"] as const;
export type Role = (typeof roles)[number];

const access: Record<Role, readonly Module[] | "*"> = {
  admin: "*",
  manager: ["dashboard", "bookings", "customers", "pricing", "expenses", "services", "content", "settings"],
  sales: ["dashboard", "bookings", "customers"],
  // "dispatcher" (DB name kept) is now the tour staff role: sees tours and who registered.
  dispatcher: ["dashboard", "bookings", "services"],
  accountant: ["dashboard", "bookings", "expenses"],
  marketing: ["dashboard", "services", "content", "settings", "pricing"],
  // people of a Blog Studio customer: nothing of the tour business, only the websites given to them (lib/blog/access)
  blog: [],
};

export const can = (role: Role, module: Module) => {
  const allowed = access[role];
  return allowed === "*" || allowed.includes(module);
};

export const roleLabels: Record<Role, string> = {
  admin: "Quản trị",
  manager: "Quản lý",
  sales: "Sales",
  dispatcher: "Nhân viên tour",
  accountant: "Kế toán",
  marketing: "Marketing",
  blog: "Blog (khách hàng)",
};
