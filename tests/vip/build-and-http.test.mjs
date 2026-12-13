// Integration tests for the members area. Needs a finished `next build`.
// Starts `next start` in demo mode and checks:
//  - logged-out requests are redirected, never served content
//  - the demo visitor gets the access-denied state, the demo member gets content
//  - no members-only content is in the static build output
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const MARKER = "VIP-SAMPLE-CONTENT-7f3a";
const PORT = 3100 + Math.floor(Math.random() * 500);
const BASE = `http://127.0.0.1:${PORT}`;
let server;

before(async () => {
  server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    env: { ...process.env, VIP_AUTH_MODE: "demo", VIP_CONTENT_SOURCE: "mock", AUTH_TRUST_HOST: "true", VERCEL_ENV: "preview", NODE_ENV: "production" },
    stdio: "ignore",
    detached: true,
  });
  for (let i = 0; i < 60; i++) {
    try { await fetch(`${BASE}/`); return; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  throw new Error("server did not start");
});

after(() => { try { process.kill(-server.pid); } catch {} });

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    e.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}

test("no members-only content in static or prerendered output", () => {
  const files = [
    ...walk(".next/static"),
    ...walk(".next/server/app").filter((f) => /\.(html|rsc|body|meta)$/.test(f)),
  ];
  assert.ok(files.length > 0, "build output missing; run next build first");
  const leaks = files.filter((f) => fs.readFileSync(f, "utf8").includes(MARKER));
  assert.deepEqual(leaks, []);
  const prerenderedVip = walk(".next/server/app/vip").filter((f) => /\.(html|rsc)$/.test(f));
  assert.deepEqual(prerenderedVip, [], "member pages must not be prerendered");
});

for (const p of ["/vip", "/vip/posts", "/vip/posts/sample-landing-zone-guardrails", "/vip/tools", "/vip/tools/cidr"]) {
  test(`logged out: ${p} redirects to sign-in without content`, async () => {
    const res = await fetch(BASE + p, { redirect: "manual" });
    assert.ok([302, 303, 307, 308].includes(res.status), `got ${res.status}`);
    assert.match(res.headers.get("location") ?? "", /\/vip\/sign-in/);
    assert.ok(!(await res.text()).includes(MARKER));
  });
}

test("logged out: forged session cookie still gets no content", async () => {
  const res = await fetch(`${BASE}/vip`, { redirect: "manual", headers: { cookie: "authjs.session-token=forged" } });
  assert.ok(!(await res.text()).includes(MARKER));
  assert.ok([302, 303, 307, 308].includes(res.status), `got ${res.status}`);
});

async function signIn(persona) {
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  const { csrfToken } = await csrfRes.json();
  const jar = csrfRes.headers.getSetCookie().map((c) => c.split(";")[0]);
  const res = await fetch(`${BASE}/api/auth/callback/demo`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: jar.join("; ") },
    body: new URLSearchParams({ csrfToken, persona, callbackUrl: "/vip" }),
  });
  jar.push(...res.headers.getSetCookie().map((c) => c.split(";")[0]));
  assert.ok(jar.some((c) => c.startsWith("authjs.session-token=")), "no session cookie issued");
  return jar.join("; ");
}

test("sign-in without a CSRF token is rejected", async () => {
  const res = await fetch(`${BASE}/api/auth/callback/demo`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ persona: "member" }),
  });
  assert.ok(!res.headers.getSetCookie().some((c) => c.startsWith("authjs.session-token=")));
});

test("demo visitor sees access denied, not content", async () => {
  const cookie = await signIn("visitor");
  const res = await fetch(`${BASE}/vip/posts/sample-landing-zone-guardrails`, { headers: { cookie } });
  const html = await res.text();
  assert.match(html, /No access yet/);
  assert.ok(!html.includes(MARKER));
});

test("demo member sees content, served private and no-store", async () => {
  const cookie = await signIn("member");
  const res = await fetch(`${BASE}/vip/posts/sample-landing-zone-guardrails`, { headers: { cookie } });
  assert.equal(res.status, 200);
  assert.ok((await res.text()).includes(MARKER));
  assert.match(res.headers.get("cache-control") ?? "", /no-store/);
  assert.match(res.headers.get("x-robots-tag") ?? "", /noindex/);
  assert.match(res.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
});

test("session cookie is httpOnly and SameSite=Lax", async () => {
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  const { csrfToken } = await csrfRes.json();
  const jar = csrfRes.headers.getSetCookie().map((c) => c.split(";")[0]);
  const res = await fetch(`${BASE}/api/auth/callback/demo`, {
    method: "POST", redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: jar.join("; ") },
    body: new URLSearchParams({ csrfToken, persona: "member" }),
  });
  const session = res.headers.getSetCookie().find((c) => c.startsWith("authjs.session-token="));
  assert.ok(session);
  assert.match(session, /HttpOnly/i);
  assert.match(session, /SameSite=Lax/i);
});

test("auth endpoint is rate limited", async () => {
  let limited = false;
  for (let i = 0; i < 15; i++) {
    const r = await fetch(`${BASE}/api/auth/callback/demo`, { method: "POST", redirect: "manual", headers: { "x-real-ip": "203.0.113.9" } });
    if (r.status === 429) { limited = true; break; }
  }
  assert.ok(limited);
});
