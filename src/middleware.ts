import { NextResponse, type NextRequest } from "next/server";

// Edge middleware for the members area and auth endpoints.
// 1. Rate-limits sign-in attempts (best effort, per instance; see threat model
//    for the Vercel Firewall rule that backs this up).
// 2. Redirects requests with no session cookie before any page code runs.
//    This is a fast path only: every page still verifies the session itself.
// 3. Marks responses private / no-store / noindex.

const WINDOW_MS = 60_000;
const MAX_POSTS = 10;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear(); // bound memory
  return recent.length > MAX_POSTS;
}

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAuthApi = pathname.startsWith("/api/auth");
  const isSignIn = pathname === "/vip/sign-in";

  if (req.method === "POST" && (isAuthApi || isSignIn)) {
    const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (rateLimited(ip)) {
      return new NextResponse("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
    }
  }

  if (!isAuthApi && !isSignIn) {
    const hasSession = SESSION_COOKIES.some((c) => req.cookies.has(c) || req.cookies.has(`${c}.0`));
    if (!hasSession) {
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

export const config = { matcher: ["/vip", "/vip/:path*", "/api/auth/:path*"] };
