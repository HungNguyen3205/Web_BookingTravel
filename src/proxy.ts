import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/lib/i18n";

const SESSION_COOKIE = "dn_session"; // keep in sync with lib/auth/session.ts

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin: optimistic check only (cookie present). Real verification happens in lib/auth/dal.ts.
  if (pathname.startsWith("/admin")) {
    const signedIn = request.cookies.has(SESSION_COOKIE);
    if (!signedIn && pathname !== "/admin/login") return NextResponse.redirect(new URL("/admin/login", request.url));
    return NextResponse.next();
  }

  // "/" → the language the visitor picked in the menu (remembered), else the phone's / browser's language when we have it
  // (Vietnamese → /vi, Korean → /ko), else English. Before 2026-12-15 everyone got English, and Vietnamese phones showed
  // Chrome's machine translation of it ("Hue" became "Màu sắc").
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : (browserLocale(request.headers.get("accept-language")) ?? defaultLocale);
  const response = NextResponse.redirect(new URL(`/${locale}`, request.url));
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

/** The first of our languages in an Accept-Language header ("vi-VN,vi;q=0.9,en-US;q=0.8"), by the visitor's preference. */
function browserLocale(header: string | null) {
  if (!header) return null;
  const wanted = header
    .split(",")
    .map((part, i) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = Number(params.find((p) => p.trim().startsWith("q="))?.trim().slice(2) ?? 1);
      return { lang: tag.split("-")[0], q: Number.isFinite(q) ? q : 0, i };
    })
    .filter((w) => w.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  return wanted.map((w) => w.lang).find(isLocale) ?? null;
}

export const config = { matcher: ["/", "/admin/:path*"] };
