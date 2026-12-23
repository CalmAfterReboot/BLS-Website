import { NextResponse, type NextRequest } from "next/server";
import { ownerApiStatus } from "@/lib/vip/guard";
import { checkSize, ConflictError, getStore, NotSignedInError } from "@/lib/vip/content/store";
import { isContentPath } from "@/lib/vip/content/paths";

// Writes for the members editor. Every request:
// 1. must come from this site (Origin matches Host) and be JSON, which a
//    cross-site form cannot send without a CORS preflight that is never granted;
// 2. must carry the owner's session, checked on the server here, not only in middleware;
// 3. may touch only safe .md paths, up to 512 KB;
// 4. must name the version it started from, so a newer change is never overwritten.

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };

function json(status: number, body: unknown) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function guard(req: NextRequest) {
  if (!sameOrigin(req)) return json(403, { error: "cross-site request refused" });
  if (!(req.headers.get("content-type") ?? "").startsWith("application/json")) return json(415, { error: "JSON only" });
  const check = await ownerApiStatus();
  if (check.status) return json(check.status, { error: check.status === 401 ? "sign in again" : "not allowed" });
  return null;
}

async function body(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json();
    return b && typeof b === "object" ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function message(raw: unknown, fallback: string): string {
  const s = typeof raw === "string" ? raw.replace(/[\r\n]+/g, " ").trim().slice(0, 120) : "";
  return s || fallback;
}

function fail(e: unknown) {
  if (e instanceof ConflictError) return json(409, { error: "This page changed since you opened it. Copy your text, reload, and apply it again." });
  if (e instanceof NotSignedInError) return json(401, { error: "Your sign-in expired. Sign in again; your text is still in the editor." });
  console.error("vip content write failed", e instanceof Error ? e.message : "unknown");
  return json(502, { error: "Saving failed. Try again." });
}

export async function PUT(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  const b = await body(req);
  if (!b) return json(400, { error: "bad request" });
  const { path, content, sha } = b;
  if (!isContentPath(path)) return json(400, { error: "invalid path" });
  if (typeof content !== "string" || !checkSize(content)) return json(413, { error: "content missing or over 512 KB" });
  if (sha !== null && typeof sha !== "string") return json(400, { error: "sha must be a string or null" });
  try {
    const store = await getStore();
    const res = await store.write(path, content, sha, message(b.message, `site: ${sha ? "edit" : "add"} ${path}`));
    return json(200, { sha: res.sha });
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await guard(req);
  if (denied) return denied;
  const b = await body(req);
  if (!b || !isContentPath(b.path) || typeof b.sha !== "string") return json(400, { error: "bad request" });
  try {
    const store = await getStore();
    await store.remove(b.path, b.sha, message(b.message, `site: delete ${b.path}`));
    return json(200, { ok: true });
  } catch (e) {
    return fail(e);
  }
}
