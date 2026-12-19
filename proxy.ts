import { expiredSessionResponse, refreshInProxy } from "@mono/auth/proxy";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { COOKIES } from "@/lib/app-config";
import { contentSecurityPolicy } from "@/lib/security-headers";

function withCsp<T extends { headers: Headers }>(response: T): T {
  response.headers.set("Content-Security-Policy", contentSecurityPolicy());
  return response;
}

/** Paths that must never spend a refresh token: the SSO hand-off and logout. */
const NO_REFRESH = ["/auth/", "/logout"];

type CookieCarrier = {
  cookies: { getAll(): { name: string; value: string }[]; set(...args: never[]): unknown };
};
const copyCookies = (from: CookieCarrier, to: CookieCarrier) => {
  for (const cookie of from.cookies.getAll()) (to.cookies.set as (c: unknown) => void)(cookie);
};

/**
 * Cookie-based routing (Next 16 proxy, ex-middleware) plus the session refresh.
 *
 * The refresh lives here because proxy is the only server layer that can write cookies
 * before a Server Component renders: a render cannot store a rotated refresh token, so
 * after the access token ran out every server render went to the BE unauthenticated.
 * Auth itself is still enforced by ProtectedPage, and the BE re-checks every request.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Refresh first, so the redirects below and the render see the new tokens.
  const refreshed = NextResponse.next();
  let expired = false;
  if (!NO_REFRESH.some((prefix) => pathname.startsWith(prefix))) {
    const { status } = await refreshInProxy({
      request,
      response: refreshed,
      cookieNames: {
        accessToken: COOKIES.accessToken,
        refreshToken: COOKIES.refreshToken,
        extra: [COOKIES.username],
      },
      apiBaseUrl: process.env.API_BASE_URL,
    });
    expired = status === "expired";
  }

  // The session was ended elsewhere (e.g. a logout in another app of the SSO session).
  // A bare 307 left client navigations stuck; the answer depends on the request kind.
  // A Server Action gets null and runs on: its apiClient ends the session itself.
  if (expired && !pathname.startsWith("/login")) {
    const answer = expiredSessionResponse({ request, refreshed });
    if (answer) return withCsp(answer);
  }

  const isAuth =
    Boolean(request.cookies.get(COOKIES.accessToken)?.value) ||
    Boolean(request.cookies.get(COOKIES.refreshToken)?.value);

  // "/" resolves the landing route from permissions in app/page.tsx; the proxy
  // has no permission data, so it only handles the signed-out case.
  if (pathname === "/" && !isAuth) {
    return withCsp(NextResponse.redirect(new URL("/login", request.url)));
  }

  if (isAuth && pathname.startsWith("/login")) {
    return withCsp(NextResponse.redirect(new URL("/", request.url)));
  }

  // Layouts can't read the pathname; the protected layout needs it for the route gate.
  // Built after the refresh: `request.cookies.set` updated the Cookie header we forward.
  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  const response = NextResponse.next({ request: { headers } });
  copyCookies(refreshed, response);
  return withCsp(response);
}

export const config = {
  // Every route except static assets, API routes and Next internals.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|health|version).*)"],
};
