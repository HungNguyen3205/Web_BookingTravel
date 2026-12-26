import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { can, roleLabels, type Module } from "@/lib/auth/permissions";
import { accessList, managedOrgs } from "@/lib/blog/access";
import { newRequestCount } from "@/lib/admin/pulse";
import { SidebarNav, type NavItem } from "./sidebar-nav";

/** "blog" is not an admin module: it shows for anyone with a website in Blog Studio (lib/blog/access) */
const NAV: (NavItem & { module: Module | "blog" })[] = [
  { href: "/admin", label: "Tổng quan", icon: "home", module: "dashboard" },
  {
    href: "/admin/services",
    label: "Tour",
    icon: "map",
    module: "services",
    // one menu entry for every kind of tour; each sub-page lists only that kind
    children: [
      { href: "/admin/services?cat=multi", label: "Tour dài ngày" },
      { href: "/admin/services?cat=day", label: "Daily tour" },
      { href: "/admin/join-tours", label: "Tour ghép" },
    ],
  },
  { href: "/admin/bookings", label: "Khách đăng ký", icon: "ticket", module: "bookings" },
  { href: "/admin/customers", label: "Khách hàng", icon: "users", module: "customers" },
  { href: "/admin/users", label: "Nhân viên", icon: "shield", module: "users" },
  { href: "/admin/finance", label: "Tài chính", icon: "wallet", module: "expenses", group: "more" },
  { href: "/admin/pricing", label: "Bảng giá", icon: "tag", module: "pricing", group: "more" },
  { href: "/admin/destinations", label: "Điểm đến", icon: "map", module: "content", group: "more" },
  { href: "/admin/home-photos", label: "Ảnh trang chủ", icon: "home", module: "content", group: "more" },
  { href: "/admin/library", label: "Kho ảnh & video", icon: "image", module: "content", group: "more" },
  { href: "/admin/videos", label: "Video", icon: "film", module: "content", group: "more" },
  { href: "/admin/blog", label: "Blog Studio", icon: "pen", module: "blog", group: "more" },
  { href: "/admin/content", label: "Nội dung web", icon: "file", module: "content", group: "more" },
  { href: "/admin/settings", label: "Cài đặt web", icon: "settings", module: "settings", group: "more" },
];

async function Sidebar() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const newRequests = can(user.role, "bookings") ? await newRequestCount() : undefined;
  const blog = (await accessList(user)).length > 0 || (await managedOrgs(user)).length > 0;
  return (
    <SidebarNav
      items={NAV.filter((i) => (i.module === "blog" ? blog : can(user.role, i.module))).map(({ href, label, icon, group, children }) => ({ href, label, icon, group, children }))}
      user={{ name: user.fullName || user.username, role: roleLabels[user.role] }}
      newRequests={newRequests}
    />
  );
}

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-screen lg:flex">
      <Suspense fallback={<aside className="hidden w-72 shrink-0 bg-night lg:block" />}>
        <Sidebar />
      </Suspense>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8 xl:px-12">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/60" />}>{children}</Suspense>
      </main>
    </div>
  );
}
