import { NextResponse, type NextRequest } from "next/server";
import { ownerApiStatus } from "@/lib/vip/guard";
import { getAssistantConfig, type Route } from "@/lib/vip/assistant/config";
import { answerText, buildMessages, explainFailure, INSTRUCTIONS_PATH, parseRequest, worthNextRoute } from "@/lib/vip/assistant/prompt";
import { getStore } from "@/lib/vip/content/store";
import { splitFrontMatter } from "@/lib/vip/content/tree";

// The "Ask" assistant. Every request:
// 1. must come from this site (Origin matches Host) and be JSON;
// 2. must carry the owner's session, checked here on the server;
// 3. is size-capped before anything is sent to the model;
// 4. sends the model key from the server only. The browser never sees the key,
//    the model name, the instructions or the raw provider error.
// The answer streams back as plain text.

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (status: number, body: unknown) => NextResponse.json(body, { status, headers: NO_STORE });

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

async function callModel(route: Route, messages: { role: string; content: string }[], signal: AbortSignal) {
  const body: Record<string, unknown> = { model: route.model, messages, stream: true, max_tokens: route.answerTokens };
  const effort = process.env.ASSISTANT_REASONING;
  if (/gpt-oss/.test(route.model)) body.reasoning_effort = effort === "low" || effort === "high" ? effort : "medium";
  return fetch(route.url, {
    method: "POST",
    headers: { authorization: `Bearer ${route.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json(403, { error: "cross-site request refused" });
  if (!(req.headers.get("content-type") ?? "").startsWith("application/json")) return json(415, { error: "JSON only" });
  const check = await ownerApiStatus();
  if (check.status) return json(check.status, { error: check.status === 401 ? "Your sign-in expired. Sign in again." : "not allowed" });

  const cfg = getAssistantConfig();
  if (!cfg.enabled) return json(404, { error: "The assistant is not set up yet." });

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json(400, { error: "bad request" });
  }
  const parsed = parseRequest(raw);
  if ("error" in parsed) return json(400, { error: parsed.error });
  // The full instructions are private content. If they cannot be read, the base rules still apply.
  let instructions = "";
  try {
    const doc = await (await getStore()).read(INSTRUCTIONS_PATH);
    if (doc) instructions = splitFrontMatter(doc.content).body;
  } catch {
    console.error("assistant: could not read the instructions page");
  }
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(55_000)]);
  let res: Response | null = null;
  let lastStatus = 0;
  let lastBody = "";
  for (let i = 0; i < cfg.routes.length; i++) {
    const route = cfg.routes[i];
    const messages = buildMessages(parsed.turns, parsed.context, instructions, route.excerptChars);
    try {
      const r = await callModel(route, messages, signal);
      if (r.ok && r.body) {
        res = r;
        break;
      }
      lastStatus = r.status;
      lastBody = await r.text().catch(() => "");
      console.error(`assistant: route ${i + 1} (${route.name}) refused`, r.status, lastBody.slice(0, 200));
      const next = cfg.routes[i + 1];
      if (!next || !worthNextRoute(r.status, lastBody, next.name === route.name)) {
        // Skip the rest of this provider's routes, but still try another provider.
        const other = cfg.routes.findIndex((x, j) => j > i && x.name !== route.name);
        if (other < 0 || !worthNextRoute(r.status, lastBody, false)) break;
        i = other - 1;
      }
    } catch (e) {
      console.error(`assistant: route ${i + 1} (${route.name}) failed`, e instanceof Error ? e.name : "unknown");
      if (signal.aborted) return json(504, { error: "The assistant took too long to start answering. Try again." });
      lastStatus = 502;
    }
  }
  if (!res || !res.body) return json(502, { error: explainFailure(lastStatus, lastBody) });

  const upstream = res.body;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let any = false;
      try {
        for await (const piece of answerText(upstream)) {
          any = true;
          controller.enqueue(encoder.encode(piece));
        }
        if (!any) controller.enqueue(encoder.encode("The model returned an empty answer. Ask again, or rephrase the question."));
      } catch {
        controller.enqueue(encoder.encode("\n\n_The answer was cut off. Ask again to get the rest._"));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { ...NO_STORE, "content-type": "text/plain; charset=utf-8" },
  });
}
