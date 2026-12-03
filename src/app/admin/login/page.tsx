import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_top,#16336a,#06152b_65%)] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center text-white">
          <p className="font-serif text-3xl font-semibold tracking-wide">
            DN<span className="text-gold-light">DRIVERGUIDE</span>
          </p>
          <p className="mt-2 text-xs uppercase tracking-[0.35em] text-white/60">Cổng quản trị</p>
        </div>
        <div className="rounded-3xl bg-paper p-8 shadow-2xl">
          <h1 className="mb-6 font-serif text-2xl font-semibold text-ink">Đăng nhập</h1>
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-sm text-white/60">
          <Link href="/" className="hover:text-gold-light">
            ← Về website
          </Link>
        </p>
      </div>
    </main>
  );
}
