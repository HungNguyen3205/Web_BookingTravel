import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "../globals.css";

const roboto = Roboto({
  subsets: ["latin", "vietnamese"],
  weight: "variable", // every weight from 100 to 900 is real Roboto, never a synthesized bold
  style: ["normal", "italic"],
  variable: "--font-roboto",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Quản trị · Da Nang Private Driver-Guide", template: "%s · Quản trị Da Nang Private Driver-Guide" },
  robots: { index: false, follow: false },
};

/** Root layout for the staff portal (separate from the public site's /[lang] root layout). */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="vi" className={roboto.variable}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
