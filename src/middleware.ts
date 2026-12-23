import { NextResponse, type NextRequest } from "next/server";

// Edge middleware for the members area, its API and the auth endpoints.
// 1. Rate-limits auth and write requests (best effort, per instance).
// 2. Turns away requests with no session cookie before any page code runs.
//    This is a fast path only: every page and API call checks the session itself.
// 3. Marks responses private / no-store / noindex.

const WINDOW_MS = 60_000;
const LIMITS = { auth: 10, write: 60 };
const hits = new Map<string, number[]>();

function rateLimited(key: string, max: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear(); // bound memory
  return recent.length > max;
}

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAuthApi = pathname.startsWith("/api/auth");
  const isVipApi = pathname.startsWith("/api/vip");
  const isSignIn = pathname === "/vip/sign-in";
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  if (req.method === "POST" && (isAuthApi || isSignIn) && rateLimited(`a:${ip}`, LIMITS.auth)) {
    return new NextResponse("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
  }
  if (isVipApi && req.method !== "GET" && rateLimited(`w:${ip}`, LIMITS.write)) {
    return new NextResponse("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
  }

  if (!isAuthApi && !isSignIn) {
    const hasSession = SESSION_COOKIES.some((c) => req.cookies.has(c) || req.cookies.has(`${c}.0`));
    if (!hasSession) {
      if (isVipApi) return NextResponse.json({ error: "sign in" }, { status: 401, headers: { "Cache-Control": "no-store" } });
      const url = req.nextUrl.clone();
      url.pathname = "/vip/sign-in";
      url.search = `?callbackUrl=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url, 307);
    }
  }

  const res = NextResponse.next();
  res.headers.set("Cache-Control", "private, no-store, max-age=0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = { matcher: ["/vip", "/vip/:path*", "/api/auth/:path*", "/api/vip/:path*"] };
