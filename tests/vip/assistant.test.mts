// Unit tests for the assistant's settings (fail closed, routes in order) and
// for how requests are checked and answers are read. Run with --conditions=react-server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { getAssistantConfig, DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL } from "../../src/lib/vip/assistant/config.ts";
import { answerText, buildMessages, explainFailure, parseRequest, worthNextRoute, BASE_RULES } from "../../src/lib/vip/assistant/prompt.ts";

const env = (e: Record<string, string>) => e as unknown as NodeJS.ProcessEnv;
const ACCOUNT = "0123456789abcdef0123456789abcdef";

test("nothing set: off", () => {
  const c = getAssistantConfig(env({}));
  assert.equal(c.enabled, false);
  assert.deepEqual(c.routes, []);
});

test("Cloudflare: main model then fallback, on the account's endpoint", () => {
  const c = getAssistantConfig(env({ CLOUDFLARE_ACCOUNT_ID: ACCOUNT, CLOUDFLARE_AI_TOKEN: "t" }));
  assert.equal(c.enabled, true);
  assert.deepEqual(c.routes.map((r) => r.model), [DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL]);
  assert.equal(c.routes[0].url, `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/v1/chat/completions`);
});

test("Cloudflare with a bad account id or no token stays off", () => {
  assert.equal(getAssistantConfig(env({ CLOUDFLARE_ACCOUNT_ID: "abc/../x", CLOUDFLARE_AI_TOKEN: "t" })).enabled, false);
  assert.equal(getAssistantConfig(env({ CLOUDFLARE_ACCOUNT_ID: ACCOUNT })).enabled, false);
});

test("Groq is added last, with a smaller page excerpt for its token limit", () => {
  const c = getAssistantConfig(env({ CLOUDFLARE_ACCOUNT_ID: ACCOUNT, CLOUDFLARE_AI_TOKEN: "t", GROQ_API_KEY: "g", ASSISTANT_FALLBACK_MODEL: "none" }));
  assert.deepEqual(c.routes.map((r) => r.name), ["cloudflare", "groq"]);
  assert.ok(c.routes[1].excerptChars < c.routes[0].excerptChars);
  assert.deepEqual(getAssistantConfig(env({ GROQ_API_KEY: "g" })).routes.map((r) => r.name), ["groq"]);
});

test("custom server: https only, except localhost", () => {
  assert.equal(getAssistantConfig(env({ ASSISTANT_BASE_URL: "http://example.com/v1", ASSISTANT_API_KEY: "k" })).enabled, false);
  assert.equal(getAssistantConfig(env({ ASSISTANT_BASE_URL: "https://example.com/v1/", ASSISTANT_API_KEY: "k" })).routes[0].url, "https://example.com/v1/chat/completions");
  assert.equal(getAssistantConfig(env({ ASSISTANT_BASE_URL: "http://127.0.0.1:4000/v1", ASSISTANT_API_KEY: "k" })).enabled, true);
  assert.equal(getAssistantConfig(env({ ASSISTANT_BASE_URL: "https://example.com/v1" })).enabled, false);
});

test("model names with odd characters are refused", () => {
  assert.equal(getAssistantConfig(env({ CLOUDFLARE_ACCOUNT_ID: ACCOUNT, CLOUDFLARE_AI_TOKEN: "t", ASSISTANT_MODEL: "x\ny" })).enabled, false);
});

test("requests: only user and assistant turns, last one a question, within limits", () => {
  assert.ok("error" in parseRequest(null));
  assert.ok("error" in parseRequest({ messages: [{ role: "system", content: "x" }] }));
  assert.ok("error" in parseRequest({ messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] }));
  assert.ok("error" in parseRequest({ messages: Array(21).fill({ role: "user", content: "a" }) }));
  const ok = parseRequest({ messages: [{ role: "user", content: "hi" }], context: { selection: "s".repeat(9000), path: 5 } });
  assert.ok(!("error" in ok));
  if (!("error" in ok)) {
    assert.equal(ok.context?.selection.length, 4000);
    assert.equal(ok.context?.path, "");
  }
});

test("messages: base rules always first, private instructions and page added after", () => {
  const m = buildMessages([{ role: "user", content: "q" }], { path: "p", title: "T", selection: "sel", excerpt: "e".repeat(5000) }, "PRIVATE", 100);
  assert.equal(m[0].role, "system");
  assert.ok(m[0].content.startsWith(BASE_RULES) && m[0].content.includes("PRIVATE"));
  assert.ok(m[1].content.includes("<highlighted>\nsel\n</highlighted>"));
  assert.ok(!m[1].content.includes("e".repeat(101)));
  assert.deepEqual(m.at(-1), { role: "user", content: "q" });
});

test("failures: plain words, no provider detail; the daily allowance stops same-provider retries only", () => {
  const daily = '{"errors":[{"code":4006,"message":"daily free allocation of 10,000 neurons"}]}';
  assert.match(explainFailure(429, daily), /free allowance/);
  assert.ok(!explainFailure(500, "secret detail").includes("secret"));
  assert.equal(worthNextRoute(429, daily, true), false);
  assert.equal(worthNextRoute(429, daily, false), true);
  assert.equal(worthNextRoute(503, "", true), true);
  assert.equal(worthNextRoute(400, "", true), false);
});

test("stream reader keeps the answer and drops reasoning", async () => {
  const lines = [
    `data: ${JSON.stringify({ choices: [{ delta: { reasoning_content: "secret thoughts" } }] })}\n`,
    `data: ${JSON.stringify({ choices: [{ delta: { content: "Hel" } }] })}\n\ndata: ${JSON.stringify({ choices: [{ delta: { content: "lo" } }] })}`,
    `\n\ndata: [DONE]\n\n`,
  ];
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      for (const l of lines) c.enqueue(new TextEncoder().encode(l));
      c.close();
    },
  });
  let out = "";
  for await (const p of answerText(stream)) out += p;
  assert.equal(out, "Hello");
});
