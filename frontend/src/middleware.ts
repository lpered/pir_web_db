import { NextRequest, NextResponse } from "next/server";

const locales = ["en", "es"] as const;
type Locale = (typeof locales)[number];

function preferredLocale(request: NextRequest): Locale {
  const saved = request.cookies.get("learnloop_locale")?.value;
  if (saved === "en" || saved === "es") return saved;

  const acceptedLanguages = request.headers.get("accept-language")?.toLowerCase() ?? "";
  return acceptedLanguages.split(",").some((language) => language.trim().startsWith("es")) ? "es" : "en";
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const firstSegment = pathname.split("/")[1];

  if (locales.includes(firstSegment as Locale)) {
    const locale = firstSegment as Locale;
    const rewrittenPath = pathname.slice(locale.length + 1) || "/";
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = rewrittenPath;

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-learnloop-locale", locale);
    const response = NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
    response.cookies.set("learnloop_locale", locale, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  }

  if (pathname === "/welcome") {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-learnloop-locale", preferredLocale(request));
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = `/${preferredLocale(request)}${pathname}`;
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
