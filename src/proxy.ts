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

  // "/" → English by default (owner decision 2026-12-08); a language the visitor picked in the menu is remembered.
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : defaultLocale;
  return NextResponse.redirect(new URL(`/${locale}`, request.url));
}

export const config = { matcher: ["/", "/admin/:path*"] };
