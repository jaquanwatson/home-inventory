import { type NextRequest, NextResponse } from "next/server";
import { getAuthConfig, SESSION_COOKIE } from "@/server/auth/config";
import { verifySessionToken } from "@/server/auth/session";

// Paths reachable without signing in: the login page, health check, and what the browser needs
// to install the app (manifest, icons, service worker, offline page).
const PUBLIC_PATHS = ["/login", "/healthz", "/manifest.webmanifest", "/sw.js", "/offline.html", "/favicon.ico"];
const PUBLIC_PREFIXES = ["/icons/"];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const config = getAuthConfig();
  if (config.mode === "disabled") return NextResponse.next();

  if (config.mode === "enabled") {
    const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, config.secret, config.password);
    if (session) return NextResponse.next();
  }

  // Not signed in (or the server is misconfigured): pages redirect to /login, everything else gets 401.
  const isPageRequest = request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html");
  if (!isPageRequest) {
    return new NextResponse("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next's build assets; everything else (pages, server actions, photos, exports) goes through auth.
  matcher: ["/((?!_next/static|_next/image).*)"],
};
