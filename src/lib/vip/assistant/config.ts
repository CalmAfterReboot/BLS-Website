import "server-only";

// Settings for the "Ask" assistant in the members area, read from environment
// variables on the server. Like the rest of the members area it fails closed:
// with nothing set the assistant is switched off and its button is hidden.
// None of these values is ever sent to the browser.
//
// The assistant tries a list of routes in order and moves to the next one
// only when a route is refused, busy or out of its daily allowance:
// 1. Cloudflare Workers AI, free up to a daily allowance:
//    CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN. ASSISTANT_MODEL and
//    ASSISTANT_FALLBACK_MODEL choose its models ("none" for no fallback).
// 2. Groq, optional, free up to its own daily limits: GROQ_API_KEY, and
//    GROQ_MODEL to change the model.
// 3. Or, instead of Cloudflare, any server with the OpenAI chat format, such
//    as a model router on the home cluster later: ASSISTANT_BASE_URL and
//    ASSISTANT_API_KEY.

export interface Route {
  /** Short name for logs only. */
  name: "cloudflare" | "groq" | "custom";
  /** Full URL of the chat completions endpoint. */
  url: string;
  apiKey: string;
  model: string;
  /** Characters of page text this route can take. Groq's free plan allows 8,000 tokens a minute. */
  excerptChars: number;
  answerTokens: number;
}

export interface AssistantConfig {
  enabled: boolean;
  /** Why it is off, or what was skipped, for logs only. */
  problems: string[];
  routes: Route[];
}

export const DEFAULT_MODEL = "@cf/openai/gpt-oss-120b";
export const DEFAULT_FALLBACK_MODEL = "@cf/nvidia/nemotron-3-120b-a12b";
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const ACCOUNT_RE = /^[a-f0-9]{32}$/i;
const MODEL_RE = /^[A-Za-z0-9@/._:-]{1,120}$/;

export function getAssistantConfig(env: NodeJS.ProcessEnv = process.env): AssistantConfig {
  const problems: string[] = [];
  const routes: Route[] = [];
  const model = env.ASSISTANT_MODEL?.trim() || DEFAULT_MODEL;
  const rawFallback = env.ASSISTANT_FALLBACK_MODEL?.trim();
  const modelOk = MODEL_RE.test(model);
  if (!modelOk) problems.push("ASSISTANT_MODEL has characters that are not allowed");

  const base = env.ASSISTANT_BASE_URL?.trim();
  if (base) {
    let u: URL | null = null;
    try {
      u = new URL(base);
    } catch {
      problems.push("ASSISTANT_BASE_URL is not a URL");
    }
    const local = u && (u.hostname === "127.0.0.1" || u.hostname === "localhost");
    const apiKey = env.ASSISTANT_API_KEY?.trim() ?? "";
    if (u && u.protocol !== "https:" && !(u.protocol === "http:" && local)) problems.push("ASSISTANT_BASE_URL must use https");
    else if (u && !apiKey) problems.push("ASSISTANT_API_KEY not set");
    else if (u && modelOk) {
      const url = `${u.origin}${u.pathname.replace(/\/+$/, "")}/chat/completions`;
      routes.push({ name: "custom", url, apiKey, model, excerptChars: 8000, answerTokens: 2000 });
      if (rawFallback && rawFallback !== "none" && MODEL_RE.test(rawFallback))
        routes.push({ name: "custom", url, apiKey, model: rawFallback, excerptChars: 8000, answerTokens: 2000 });
    }
  } else {
    const account = env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? "";
    const token = env.CLOUDFLARE_AI_TOKEN?.trim() ?? "";
    if (account || token) {
      if (!ACCOUNT_RE.test(account)) problems.push("CLOUDFLARE_ACCOUNT_ID is not a 32 character account id");
      else if (!token) problems.push("CLOUDFLARE_AI_TOKEN not set");
      else if (modelOk) {
        const url = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`;
        routes.push({ name: "cloudflare", url, apiKey: token, model, excerptChars: 8000, answerTokens: 2000 });
        const fallback = rawFallback === "none" ? "" : rawFallback || DEFAULT_FALLBACK_MODEL;
        if (fallback && MODEL_RE.test(fallback) && fallback !== model)
          routes.push({ name: "cloudflare", url, apiKey: token, model: fallback, excerptChars: 8000, answerTokens: 2000 });
      }
    }
  }

  const groqKey = env.GROQ_API_KEY?.trim() ?? "";
  if (groqKey) {
    const groqModel = env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
    if (MODEL_RE.test(groqModel)) routes.push({ name: "groq", url: GROQ_URL, apiKey: groqKey, model: groqModel, excerptChars: 3000, answerTokens: 1500 });
    else problems.push("GROQ_MODEL has characters that are not allowed");
  }

  if (routes.length === 0 && problems.length === 0) problems.push("no model settings");
  return { enabled: routes.length > 0, problems, routes };
}
