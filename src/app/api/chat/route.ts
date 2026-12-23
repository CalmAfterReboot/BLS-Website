import { NextRequest, NextResponse } from "next/server";
import { cleanMessages } from "@/lib/chat/messages";

// The public chat. The browser only ever talks to this route; the chat
// service's address and token stay on the server, and every failure reaches
// the visitor as one plain message with no internal detail.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16_000;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const TIMEOUT_MS = 25_000;

// Best-effort, per-instance limit. The chat service applies the real limit.
const hits = new Map<string, { count: number; reset: number }>();

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function limited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5_000) hits.clear();
  const e = hits.get(ip);
  if (!e || now > e.reset) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  e.count += 1;
  return e.count > MAX_PER_WINDOW;
}

function sameSite(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

const UNAVAILABLE = { error: "unavailable" } as const;

export async function POST(req: NextRequest) {
  const url = process.env.CHAT_SERVICE_URL;
  const token = process.env.CHAT_SERVICE_TOKEN;
  if (!url || !token) return NextResponse.json(UNAVAILABLE, { status: 503 });

  if (!sameSite(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const ip = clientIp(req);
  if (limited(ip)) return NextResponse.json({ error: "busy" }, { status: 429 });

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "too large" }, { status: 413 });

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const messages = cleanMessages((parsed as { messages?: unknown } | null)?.messages);
  if (!messages) return NextResponse.json({ error: "bad request" }, { status: 400 });

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Chat-Token": token, "X-Client-IP": ip },
      body: JSON.stringify({ messages }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.status === 429) return NextResponse.json({ error: "busy" }, { status: 429 });
    if (!res.ok) {
      console.error("chat service status", res.status);
      return NextResponse.json(UNAVAILABLE, { status: 502 });
    }
    const data = (await res.json()) as { reply?: unknown };
    if (typeof data.reply !== "string") return NextResponse.json(UNAVAILABLE, { status: 502 });
    return NextResponse.json({ reply: data.reply }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("chat service unreachable", err instanceof Error ? err.name : "error");
    return NextResponse.json(UNAVAILABLE, { status: 502 });
  }
}
