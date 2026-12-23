import "server-only";
import { headers } from "next/headers";
import { getToken } from "next-auth/jwt";

// Reads the GitHub user token out of the encrypted session cookie, on the
// server. Returns null if there is no valid session or the token has expired.
export async function getGithubUserToken(): Promise<string | null> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  const h = await headers();
  const secure = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim() === "https";
  const jwt = await getToken({ req: { headers: h }, secret, secureCookie: secure });
  const gh = typeof jwt?.gh === "string" ? jwt.gh : null;
  const exp = typeof jwt?.ghExp === "number" ? jwt.ghExp : null;
  if (!gh) return null;
  if (exp && exp * 1000 < Date.now() + 30_000) return null;
  return gh;
}
